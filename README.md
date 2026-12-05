# BIM Progress Matrix (Power BI custom visual)

A Power BI custom visual for construction progress. It shows planned vs actual progress by zone / storey and discipline, and colours each cell by how far behind it is.

I built it because the standard matrix and bar charts make it hard to see at a glance which floor and which trade is slipping.

## How it works

Fields:

| Field | Role | Example |
|---|---|---|
| Zone / Storey | Category | L01, L02, Zone A |
| Discipline | Series | Structure, MEP, Architecture |
| Planned % | Value (0-100) | 80 |
| Actual % | Value (0-100) | 75 |

Colour rules (variance = planned minus actual):

- Green: 5% or less
- Amber: 5% to 15%
- Red: more than 15%

The thresholds and colours can be changed in the format pane. Tooltips show planned, actual and variance.

## Sample data

```csv
Zone,Discipline,Planned %,Actual %
L01,Structure,80,75
L01,MEP,50,30
L01,Architecture,60,60
L02,Structure,70,75
L02,MEP,40,35
L02,Architecture,55,50
L03,Structure,60,55
L03,MEP,30,25
L03,Architecture,45,45
```

## Build it

Needs Node.js and the Power BI visuals tools (`npm i -g powerbi-visuals-tools`).

```bash
git clone https://github.com/MohamedShaabanAhmed/Progress-Matrix-Visual.git
cd Progress-Matrix-Visual
npm install
npm run package
```

The .pbiviz file is created in `dist/`. In Power BI Desktop: Visualizations pane, then ..., then Import a visual from a file.

## Status

Early version. It builds and packages, but I have not run it on a live project report yet. If you try it, I would like to hear how it goes.

Built with TypeScript, D3 and the Power BI visuals API.
