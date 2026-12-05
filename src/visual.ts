"use strict";

import powerbi from "powerbi-visuals-api";
import { select as d3Select } from "d3-selection";
import { scaleLinear, scaleBand, ScaleLinear, ScaleBand } from "d3-scale";
import { axisBottom, axisLeft } from "d3-axis";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import DataView = powerbi.DataView;
import IViewport = powerbi.IViewport;

interface ProgressDataPoint {
  zone: string;
  discipline: string;
  plannedPercent: number;
  actualPercent: number;
  variance: number;
  color: string;
}

interface GroupedData {
  zone: string;
  items: ProgressDataPoint[];
}

interface VisualSettings {
  goodColor: string;
  warningColor: string;
  criticalColor: string;
  showPlanned: boolean;
  showActual: boolean;
  showVariance: boolean;
}

export class Visual implements IVisual {
  private target: HTMLElement;
  private svg: any;
  private container: any;
  private xAxis: any;
  private yAxis: any;
  private bars: any;
  private settings: VisualSettings;

  constructor(options: VisualConstructorOptions) {
    this.target = options.element;
    this.settings = {
      goodColor: "#28a745",
      warningColor: "#ffc107",
      criticalColor: "#dc3545",
      showPlanned: true,
      showActual: true,
      showVariance: true
    };

    this.svg = d3Select(this.target)
      .append("svg")
      .classed("bim-progress-matrix", true);

    this.container = this.svg.append("g")
      .classed("container", true);

    this.xAxis = this.container.append("g")
      .classed("x-axis", true);

    this.yAxis = this.container.append("g")
      .classed("y-axis", true);

    this.bars = this.container.append("g")
      .classed("bars", true);
  }

  public update(options: VisualUpdateOptions): void {
    const dataView: DataView = options?.dataViews?.[0];
    
    if (!dataView?.categorical) {
      this.clearVisual();
      return;
    }

    const viewport: IViewport = options.viewport;
    const margin = { top: 20, right: 20, bottom: 60, left: 100 };
    const width = Math.max(100, viewport.width - margin.left - margin.right);
    const height = Math.max(100, viewport.height - margin.top - margin.bottom);

    this.svg
      .attr("width", viewport.width)
      .attr("height", viewport.height);

    this.container
      .attr("transform", `translate(${margin.left},${margin.top})`);

    if (dataView.metadata?.objects) {
      const objects = dataView.metadata.objects;
      if (objects.colorSettings) {
        this.settings.goodColor = this.getColorValue(objects.colorSettings, "goodColor", this.settings.goodColor);
        this.settings.warningColor = this.getColorValue(objects.colorSettings, "warningColor", this.settings.warningColor);
        this.settings.criticalColor = this.getColorValue(objects.colorSettings, "criticalColor", this.settings.criticalColor);
      }
      if (objects.displaySettings) {
        this.settings.showPlanned = this.getBoolValue(objects.displaySettings, "showPlanned", this.settings.showPlanned);
        this.settings.showActual = this.getBoolValue(objects.displaySettings, "showActual", this.settings.showActual);
        this.settings.showVariance = this.getBoolValue(objects.displaySettings, "showVariance", this.settings.showVariance);
      }
    }

    const dataPoints = this.transformData(dataView);

    if (dataPoints.length === 0) {
      this.clearVisual();
      return;
    }

    const zones = Array.from(new Set(dataPoints.map(d => d.zone)));
    const disciplines = Array.from(new Set(dataPoints.map(d => d.discipline)));

    const yScale: ScaleBand<string> = scaleBand()
      .domain(zones)
      .range([0, height])
      .padding(0.1);

    const xScale: ScaleLinear<number, number> = scaleLinear()
      .domain([0, 100])
      .range([0, width]);

    this.xAxis
      .attr("transform", `translate(0,${height})`)
      .call(axisBottom(xScale).ticks(10).tickFormat((d: any) => `${d}%`));

    this.yAxis
      .call(axisLeft(yScale));

    const groupedData = this.groupDataByZone(dataPoints);
    const barHeight = yScale.bandwidth() / Math.max(1, disciplines.length);

    const barGroups = this.bars
      .selectAll(".bar-group")
      .data(groupedData);

    barGroups.exit().remove();

    const barGroupsEnter = barGroups
      .enter()
      .append("g")
      .classed("bar-group", true);

    const allBarGroups = barGroupsEnter.merge(barGroups);

    allBarGroups.attr("transform", (d: GroupedData) => `translate(0,${yScale(d.zone)})`);

    const bars = allBarGroups.selectAll(".progress-bar")
      .data((d: GroupedData) => d.items);

    bars.exit().remove();

    const barsEnter = bars
      .enter()
      .append("rect")
      .classed("progress-bar", true);

    const allBars = barsEnter.merge(bars);

    allBars
      .attr("x", 0)
      .attr("y", (_d: any, i: number) => i * barHeight)
      .attr("width", (d: any) => xScale(d.actualPercent))
      .attr("height", barHeight - 2)
      .attr("fill", (d: any) => d.color)
      .attr("stroke", "#333")
      .attr("stroke-width", 1);

    allBars.each(function(this: any, d: any) {
      d3Select(this).select("title").remove();
      d3Select(this).append("title")
        .text(`${d.zone} - ${d.discipline}\nPlanned: ${d.plannedPercent.toFixed(1)}%\nActual: ${d.actualPercent.toFixed(1)}%\nVariance: ${d.variance.toFixed(1)}%`);
    });

    if (this.settings.showPlanned) {
      const plannedLines = allBarGroups.selectAll(".planned-line")
        .data((d: GroupedData) => d.items);

      plannedLines.exit().remove();

      const plannedLinesEnter = plannedLines
        .enter()
        .append("line")
        .classed("planned-line", true);

      const allPlannedLines = plannedLinesEnter.merge(plannedLines);

      allPlannedLines
        .attr("x1", (d: any) => xScale(d.plannedPercent))
        .attr("x2", (d: any) => xScale(d.plannedPercent))
        .attr("y1", (_d: any, i: number) => i * barHeight)
        .attr("y2", (_d: any, i: number) => (i + 1) * barHeight - 2)
        .attr("stroke", "#000")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "4,4");
    }

    const labels = allBarGroups.selectAll(".discipline-label")
      .data((d: GroupedData) => d.items);

    labels.exit().remove();

    const labelsEnter = labels
      .enter()
      .append("text")
      .classed("discipline-label", true);

    const allLabels = labelsEnter.merge(labels);

    allLabels
      .attr("x", -5)
      .attr("y", (_d: any, i: number) => i * barHeight + barHeight / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", "end")
      .attr("font-size", "10px")
      .attr("fill", "#666")
      .text((d: any) => d.discipline);
  }

  private transformData(dataView: DataView): ProgressDataPoint[] {
    const categorical = dataView.categorical;
    if (!categorical?.categories || !categorical.categories[0]) {
      return [];
    }

    const categories = categorical.categories[0];
    const grouped = categorical.values?.grouped();
    
    if (!grouped) {
      return [];
    }

    const dataPoints: ProgressDataPoint[] = [];

    for (let i = 0; i < categories.values.length; i++) {
      const zone = categories.values[i] as string;

      for (const group of grouped) {
        const discipline = group.name as string;
        let plannedPercent = 0;
        let actualPercent = 0;

        for (const value of group.values) {
          const roleName = value.source.roles;
          if (roleName?.plannedValue) {
            plannedPercent = (value.values[i] as number) || 0;
          } else if (roleName?.actualValue) {
            actualPercent = (value.values[i] as number) || 0;
          }
        }

        const variance = plannedPercent - actualPercent;
        const color = this.getVarianceColor(Math.abs(variance));

        dataPoints.push({
          zone,
          discipline,
          plannedPercent,
          actualPercent,
          variance,
          color
        });
      }
    }

    return dataPoints;
  }

  private groupDataByZone(dataPoints: ProgressDataPoint[]): GroupedData[] {
    const grouped = new Map<string, ProgressDataPoint[]>();

    for (const point of dataPoints) {
      if (!grouped.has(point.zone)) {
        grouped.set(point.zone, []);
      }
      grouped.get(point.zone)!.push(point);
    }

    return Array.from(grouped.entries()).map(([zone, items]) => ({
      zone,
      items
    }));
  }

  private getVarianceColor(variance: number): string {
    if (variance <= 5) {
      return this.settings.goodColor;
    } else if (variance <= 15) {
      return this.settings.warningColor;
    } else {
      return this.settings.criticalColor;
    }
  }

  private getColorValue(obj: any, propertyName: string, defaultValue: string): string {
    if (obj[propertyName]?.solid?.color) {
      return obj[propertyName].solid.color;
    }
    return defaultValue;
  }

  private getBoolValue(obj: any, propertyName: string, defaultValue: boolean): boolean {
    if (obj[propertyName] !== undefined) {
      return obj[propertyName];
    }
    return defaultValue;
  }

  private clearVisual(): void {
    this.bars.selectAll("*").remove();
    this.xAxis.selectAll("*").remove();
    this.yAxis.selectAll("*").remove();
  }

  public getFormattingModel(): powerbi.visuals.FormattingModel {
    return { cards: [] };
  }
}
