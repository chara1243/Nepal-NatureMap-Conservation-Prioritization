# Methodology

## 1. Research Design

This project applies a spatial conservation prioritization framework to Nepal using four NatureMap ranking datasets.

## 2. Conservation Scenarios

Four scenarios are compared:

- Biodiversity.
- Biodiversity and carbon.
- Biodiversity and water.
- Biodiversity, carbon and water.

## 3. Spatial Analysis

All datasets are clipped to the Nepal boundary. A common valid-data mask is applied before comparing scenarios.

Global priority classes are generated using the ranking thresholds 10, 20, 30 and 50.

National percentile thresholds are also calculated to examine priorities relative to Nepal's own spatial distribution.

## 4. Scenario Agreement

A spatial agreement index counts the number of scenarios in which each pixel falls within the global top 10% priority class.

The agreement score ranges from zero to four.

## 5. Rank Change

Combined ranks are compared with biodiversity-only ranks.

Rank change is calculated as:

Combined rank minus biodiversity rank.

Negative values indicate improved numerical ranking in the combined scenario. Positive values indicate a lower numerical priority.

## 6. Spatial Overlap

The Jaccard similarity coefficient is calculated as:

Jaccard = Intersection area / Union area.

This measures spatial overlap between pairs of priority scenarios.

## 7. Administrative Analysis

Priority areas are summarized within Nepal's provincial and district boundaries.

## 8. Protected-Area Gap Analysis

Priority areas are divided into those inside and outside mapped protected areas.

## 9. Elevation Analysis

Priority distributions are examined across six elevation classes:

- Below 500 m.
- 500 to 1,000 m.
- 1,000 to 2,000 m.
- 2,000 to 3,000 m.
- 3,000 to 4,000 m.
- Above 4,000 m.

## 10. Land-Cover Analysis

Priority distributions are summarized by MODIS IGBP land-cover classes.

## 11. Statistical Outputs

The workflow produces national, provincial, district, protected-area, elevation and land-cover statistics.

## 12. Limitations

The analysis depends on the spatial resolution, temporal reference, assumptions and ranking methodology of the original NatureMap datasets. Prioritization ranks should not be interpreted as direct measurements of ecosystem-service quantities.
