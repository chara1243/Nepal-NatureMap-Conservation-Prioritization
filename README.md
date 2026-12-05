# Nepal NatureMap Conservation Prioritization

## Project Overview

This project develops a national-scale conservation prioritization framework for Nepal using Google Earth Engine and NatureMap datasets.

The analysis evaluates four conservation scenarios:

1. Biodiversity prioritization.
2. Biodiversity and carbon prioritization.
3. Biodiversity and water prioritization.
4. Combined biodiversity, carbon and water prioritization.

## Research Objectives

- Map conservation priority areas across Nepal.
- Compare spatial patterns among four NatureMap scenarios.
- Identify areas of agreement and disagreement.
- Assess priority coverage within existing protected areas.
- Examine conservation priorities across provinces and districts.
- Evaluate priority distributions across elevation and land-cover classes.
- Generate national conservation statistics and publication-quality spatial outputs.

## Study Area

Nepal, South Asia.

## Data Sources

- NatureMap biodiversity prioritization datasets.
- NatureMap biodiversity and carbon datasets.
- NatureMap biodiversity and water datasets.
- NatureMap combined biodiversity, carbon and water datasets.
- Nepal national, provincial and district boundaries.
- Protected-area boundary dataset.
- Copernicus or other documented elevation data.
- MODIS annual land-cover data.

## Software and Tools

- Google Earth Engine.
- JavaScript.
- QGIS or ArcGIS for map preparation.
- R or Python for statistical analysis and visualization.

## Repository Structure

```text
gee_code/     Google Earth Engine scripts
docs/         Research methodology and documentation
figures/      Publication figures
outputs/      Exported analytical outputs
```

## How to Run

1. Open the Google Earth Engine Code Editor.
2. Upload the required Nepal administrative boundary assets.
3. Upload the protected-area boundary asset.
4. Update the asset paths in the project configuration.
5. Run `gee_code/nepal_naturemap_analysis.js`.
6. Inspect the Console and execute export tasks.

## Important Interpretation

NatureMap ranking layers represent conservation prioritization ranks. They do not directly measure species richness, carbon stock or water availability.

Lower rank values indicate higher priority under the relevant prioritization scenario, subject to verification of the source dataset documentation.

## Research Outputs

- National conservation priority maps.
- Province and district statistics.
- Scenario agreement maps.
- Jaccard similarity statistics.
- Protected-area gap analysis.
- Elevation-based priority analysis.
- Land-cover-based priority analysis.
- GeoTIFF and CSV outputs.

## Reproducibility

Users must provide their own accessible GEE assets and verify the input dataset versions, projections, spatial resolution and reference dates before reproducing the analysis.

## Citation

Please cite the original NatureMap dataset and associated research publication when using the source data.

## License

MIT License, subject to the licenses and usage conditions of the original datasets.
