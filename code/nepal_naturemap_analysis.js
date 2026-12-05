
/***************************************************************
 NEPAL NATIONAL MULTI-BENEFIT CONSERVATION PRIORITIZATION
 -------------------------------------------------------------
 Research framework:
 1. Biodiversity prioritization
 2. Biodiversity + Carbon
 3. Biodiversity + Water
 4. Biodiversity + Carbon + Water
 5. Global priority classification
 6. Nepal-specific priority classification
 7. Scenario agreement and spatial overlap
 8. Conservation rank changes
 9. National area statistics
10. Province and district statistics
11. Protected-area gap analysis
12. Elevation-based analysis
13. Land-cover analysis
14. GeoTIFF and CSV exports

 Platform: Google Earth Engine
 Main source: NatureMap
***************************************************************/


// =============================================================
// SECTION 1. PROJECT CONFIGURATION
// =============================================================

// Replace these paths with your actual GEE asset IDs.

var ASSETS = {

  nepal:
    'projects/mygeepr/assets/Nepal',

  provinces:
    'projects/mygeepr/assets/Nepal_Provinces',

  districts:
    'projects/mygeepr/assets/Nepal_Districts',

  protectedAreas:
    'projects/mygeepr/assets/Nepal_Protected_Areas'

};

// Analysis parameters.

var CONFIG = {

  scale: 10000,

  maxPixels: 1e13,

  tileScale: 4,

  globalThresholds: [10, 20, 30, 50],

  nationalPercentiles: [10, 20, 30, 50],

  exportFolder: 'Nepal_NatureMap_Research',

  startMapZoom: 7,

  landCoverYear: 2022

};


// =============================================================
// SECTION 2. STUDY AREA
// =============================================================

var nepal = ee.FeatureCollection(ASSETS.nepal);

var provinces = ee.FeatureCollection(ASSETS.provinces);

var districts = ee.FeatureCollection(ASSETS.districts);

var protectedAreas = ee.FeatureCollection(
  ASSETS.protectedAreas
);

var roi = nepal.geometry();

Map.centerObject(nepal, CONFIG.startMapZoom);

print('STUDY AREA', nepal);

print('PROVINCES', provinces.size());

print('DISTRICTS', districts.size());

print('PROTECTED AREAS', protectedAreas.size());


// Inspect administrative field names.

print('Province properties',
  provinces.first().propertyNames());

print('District properties',
  districts.first().propertyNames());


// =============================================================
// SECTION 3. NATUREMAP DATASETS
// =============================================================

// Biodiversity.

var biodiversity = ee.Image(
  'projects/sat-io/open-datasets/naturemap/biodiversity/minshort_speciestargets_esh10km_repruns10_ranked'
).select(0).rename('Biodiversity');


// Biodiversity + Carbon.

var biodiversityCarbon = ee.Image(
  'projects/sat-io/open-datasets/naturemap/biodiversity-carbon/minshort_speciestargets_carbon_esh10km_repruns10_ranked'
).select(0).rename('Biodiversity_Carbon');


// Biodiversity + Water.

var biodiversityWater = ee.Image(
  'projects/sat-io/open-datasets/naturemap/biodiversity-water/minshort_speciestargets_water_esh10km_repruns10_ranked'
).select(0).rename('Biodiversity_Water');


// Biodiversity + Carbon + Water.

var combined = ee.Image(
  'projects/sat-io/open-datasets/naturemap/biodiversity-carbon-water/minshort_speciestargets_carbon_water_esh10km_repruns10_ranked'
).select(0).rename('Combined');


// Clip all layers to Nepal.

biodiversity = biodiversity.clip(roi);

biodiversityCarbon = biodiversityCarbon.clip(roi);

biodiversityWater = biodiversityWater.clip(roi);

combined = combined.clip(roi);


// =============================================================
// SECTION 4. DATA QUALITY AND PROJECTION INSPECTION
// =============================================================

print('Biodiversity projection',
  biodiversity.projection());

print('Carbon projection',
  biodiversityCarbon.projection());

print('Water projection',
  biodiversityWater.projection());

print('Combined projection',
  combined.projection());

print('Biodiversity nominal scale',
  biodiversity.projection().nominalScale());

print('Combined nominal scale',
  combined.projection().nominalScale());


// Print minimum and maximum values.

function inspectImage(image, name) {

  var stats = image.reduceRegion({

    reducer: ee.Reducer.minMax(),

    geometry: roi,

    scale: CONFIG.scale,

    maxPixels: CONFIG.maxPixels,

    tileScale: CONFIG.tileScale

  });

  print(name + ' min/max', stats);

}

inspectImage(biodiversity, 'Biodiversity');

inspectImage(biodiversityCarbon, 'Biodiversity Carbon');

inspectImage(biodiversityWater, 'Biodiversity Water');

inspectImage(combined, 'Combined');


// =============================================================
// SECTION 5. COMMON VALID DATA MASK
// =============================================================

// Ensure comparisons use pixels with data in all four layers.

var scenarioStack = ee.Image.cat([

  biodiversity,

  biodiversityCarbon,

  biodiversityWater,

  combined

]);

var commonMask = scenarioStack.mask()
  .reduce(ee.Reducer.min());

biodiversity = biodiversity.updateMask(commonMask);

biodiversityCarbon =
  biodiversityCarbon.updateMask(commonMask);

biodiversityWater =
  biodiversityWater.updateMask(commonMask);

combined = combined.updateMask(commonMask);


// Scenario dictionary.

var scenarios = {

  Biodiversity: biodiversity,

  Biodiversity_Carbon: biodiversityCarbon,

  Biodiversity_Water: biodiversityWater,

  Combined: combined

};

var scenarioNames = [

  'Biodiversity',

  'Biodiversity_Carbon',

  'Biodiversity_Water',

  'Combined'

];


// =============================================================
// SECTION 6. MAP VISUALIZATION
// =============================================================

var gradientPalette = [

  '7a0403',
  'c92903',
  'f56918',
  'fbb938',
  'c9ef34',
  '74fe5d',
  '1be5b5',
  '35abf8',
  '4662d8',
  '30123b'

];

Map.addLayer(

  biodiversity,

  {min: 1, max: 100, palette: gradientPalette},

  '01 Biodiversity',

  false

);

Map.addLayer(

  biodiversityCarbon,

  {min: 1, max: 100, palette: gradientPalette},

  '02 Biodiversity + Carbon',

  false

);

Map.addLayer(

  biodiversityWater,

  {min: 1, max: 100, palette: gradientPalette},

  '03 Biodiversity + Water',

  false

);

Map.addLayer(

  combined,

  {min: 1, max: 100, palette: gradientPalette},

  '04 Combined Multi-benefit Ranking',

  true

);


// Nepal boundary.

Map.addLayer(

  nepal.style({

    color: '000000',

    fillColor: '00000000',

    width: 2

  }),

  {},

  'Nepal Boundary',

  true

);


// =============================================================
// SECTION 7. GLOBAL PRIORITY CLASSIFICATION
// =============================================================

// Global top 10, 20, 30 and 50 percent.
//
// This assumes the input values are global percentile ranks
// from 1 to 100, where lower values indicate higher priority.

function getGlobalPriority(image, threshold) {

  return image.gte(1)

    .and(image.lte(threshold))

    .updateMask(commonMask)

    .rename('Priority');

}


// Generate priority masks for all scenarios.

var globalPriority = {};

scenarioNames.forEach(function(name) {

  globalPriority[name] = {};

  CONFIG.globalThresholds.forEach(function(threshold) {

    globalPriority[name][threshold] =
      getGlobalPriority(
        scenarios[name],
        threshold
      );

  });

});


// Display combined priority classes.

Map.addLayer(

  globalPriority.Combined[10].selfMask(),

  {palette: ['FF0000']},

  'Global Top 10%',

  false

);

Map.addLayer(

  globalPriority.Combined[20].selfMask(),

  {palette: ['FFA500']},

  'Global Top 20%',

  false

);

Map.addLayer(

  globalPriority.Combined[30].selfMask(),

  {palette: ['FFFF00']},

  'Global Top 30%',

  false

);

Map.addLayer(

  globalPriority.Combined[50].selfMask(),

  {palette: ['0000FF']},

  'Global Top 50%',

  false

);


// =============================================================
// SECTION 8. NEPAL-SPECIFIC PRIORITY CLASSIFICATION
// =============================================================

// Calculate national percentiles for each scenario.

var nationalThresholds = ee.FeatureCollection(

  scenarioNames.map(function(name) {

    var image = ee.Image(scenarios[name]);

    var result = image.reduceRegion({

      reducer: ee.Reducer.percentile(
        CONFIG.nationalPercentiles
      ),

      geometry: roi,

      scale: CONFIG.scale,

      maxPixels: CONFIG.maxPixels,

      tileScale: CONFIG.tileScale

    });

    return ee.Feature(null, result).set(
      'Scenario', name
    );

  })

);

print('Nepal-specific percentile thresholds',
  nationalThresholds);


// Extract combined scenario thresholds.

var combinedPercentiles = combined.reduceRegion({

  reducer: ee.Reducer.percentile(
    CONFIG.nationalPercentiles
  ),

  geometry: roi,

  scale: CONFIG.scale,

  maxPixels: CONFIG.maxPixels,

  tileScale: CONFIG.tileScale

});

print('Combined Nepal percentiles',
  combinedPercentiles);


// National percentile masks.

var nationalPriority = {};

CONFIG.nationalPercentiles.forEach(function(p) {

  var threshold = ee.Number(
    combinedPercentiles.get('Combined_p' + p)
  );

  nationalPriority[p] = combined.lte(threshold)
    .and(combined.gte(1))
    .updateMask(commonMask)
    .rename('National_Top_' + p);

});

Map.addLayer(

  nationalPriority[10].selfMask(),

  {palette: ['00FF00']},

  'Nepal-specific Top 10%',

  false

);

Map.addLayer(

  nationalPriority[30].selfMask(),

  {palette: ['00FFFF']},

  'Nepal-specific Top 30%',

  false

);


// =============================================================
// SECTION 9. SCENARIO AGREEMENT
// =============================================================

// Count the number of scenarios in which a pixel
// appears in the global top 10%.

var agreement = globalPriority.Biodiversity[10]

  .add(globalPriority.Biodiversity_Carbon[10])

  .add(globalPriority.Biodiversity_Water[10])

  .add(globalPriority.Combined[10])

  .rename('Scenario_Agreement')

  .updateMask(commonMask);


Map.addLayer(

  agreement,

  {

    min: 0,

    max: 4,

    palette: [

      'FFFFFF',

      'FFFF00',

      'FFA500',

      'FF4500',

      '8B0000'

    ]

  },

  'Scenario Agreement 0 to 4',

  false

);


// All four scenarios.

var allFour = agreement.eq(4);

Map.addLayer(

  allFour.selfMask(),

  {palette: ['00FF00']},

  'Priority in All Four Scenarios',

  false

);


// Three or more scenarios.

var threePlus = agreement.gte(3);

Map.addLayer(

  threePlus.selfMask(),

  {palette: ['FF0000']},

  'Priority in Three or More Scenarios',

  false

);


// At least two scenarios.

var twoPlus = agreement.gte(2);

Map.addLayer(

  twoPlus.selfMask(),

  {palette: ['0000FF']},

  'Priority in Two or More Scenarios',

  false

);


// =============================================================
// SECTION 10. RANK CHANGE ANALYSIS
// =============================================================

// Positive: worse numerical rank.
// Negative: better numerical rank.

var rankChange = combined

  .subtract(biodiversity)

  .rename('Combined_Minus_Biodiversity');


Map.addLayer(

  rankChange,

  {

    min: -50,

    max: 50,

    palette: [

      '08306b',

      '4292c6',

      'ffffff',

      'fdae61',

      'd7191c'

    ]

  },

  'Rank Change: Combined vs Biodiversity',

  false

);


// Absolute rank change.

var absoluteRankChange = rankChange

  .abs()

  .rename('Absolute_Rank_Change');


Map.addLayer(

  absoluteRankChange,

  {

    min: 0,

    max: 50,

    palette: [

      'FFFFFF',

      'FFFF00',

      'FF9900',

      'FF0000'

    ]

  },

  'Absolute Rank Change',

  false

);


// =============================================================
// SECTION 11. AREA CALCULATION FUNCTIONS
// =============================================================

// Calculate pixel area in square kilometres.

var areaImage = ee.Image.pixelArea()

  .divide(1e6)

  .rename('Area_km2');


// Total common valid area.

var totalValidArea = areaImage

  .updateMask(commonMask)

  .reduceRegion({

    reducer: ee.Reducer.sum(),

    geometry: roi,

    scale: CONFIG.scale,

    maxPixels: CONFIG.maxPixels,

    tileScale: CONFIG.tileScale,

    crs: combined.projection()

  });


var totalNepalValidArea = ee.Number(
  totalValidArea.get('Area_km2')
);

print('Total common valid area (km2)',
  totalNepalValidArea);


// Function for area statistics.

function calculatePriorityArea(image, threshold, name) {

  var mask = image.gte(1)

    .and(image.lte(threshold))

    .updateMask(commonMask);


  var area = areaImage

    .updateMask(mask)

    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: roi,

      scale: CONFIG.scale,

      maxPixels: CONFIG.maxPixels,

      tileScale: CONFIG.tileScale,

      crs: combined.projection()

    });


  var areaValue = ee.Number(
    ee.Algorithms.If(
      area.get('Area_km2'),
      area.get('Area_km2'),
      0
    )
  );


  var percentage = areaValue

    .divide(totalNepalValidArea)

    .multiply(100);


  return ee.Feature(null, {

    'Scenario': name,

    'Global_Priority_Threshold': threshold,

    'Priority_Area_km2': areaValue,

    'Percentage_of_Valid_Area': percentage

  });

}


// National area table.

var nationalAreaResults = ee.FeatureCollection(

  scenarioNames.map(function(name) {

    return ee.FeatureCollection(

      CONFIG.globalThresholds.map(function(threshold) {

        return calculatePriorityArea(

          scenarios[name],

          threshold,

          name

        );

      })

    );

  })

).flatten();


print('National priority area statistics',
  nationalAreaResults);


// Export.

Export.table.toDrive({

  collection: nationalAreaResults,

  description: '01_National_Priority_Area_Statistics',

  folder: CONFIG.exportFolder,

  fileNamePrefix: 'National_Priority_Area_Statistics',

  fileFormat: 'CSV'

});


// =============================================================
// SECTION 12. PAIRWISE JACCARD SIMILARITY
// =============================================================

function calculateJaccard(imageA, imageB, nameA, nameB) {

  var a = imageA.gte(1)

    .and(imageA.lte(10))

    .updateMask(commonMask);


  var b = imageB.gte(1)

    .and(imageB.lte(10))

    .updateMask(commonMask);


  var intersection = a.and(b);

  var union = a.or(b);


  var intersectionArea = areaImage

    .updateMask(intersection)

    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: roi,

      scale: CONFIG.scale,

      maxPixels: CONFIG.maxPixels,

      tileScale: CONFIG.tileScale,

      crs: combined.projection()

    });


  var unionArea = areaImage

    .updateMask(union)

    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: roi,

      scale: CONFIG.scale,

      maxPixels: CONFIG.maxPixels,

      tileScale: CONFIG.tileScale,

      crs: combined.projection()

    });


  var intArea = ee.Number(
    ee.Algorithms.If(
      intersectionArea.get('Area_km2'),
      intersectionArea.get('Area_km2'),
      0
    )
  );


  var unionValue = ee.Number(
    unionArea.get('Area_km2')
  );


  return ee.Feature(null, {

    'Scenario_A': nameA,

    'Scenario_B': nameB,

    'Intersection_km2': intArea,

    'Union_km2': unionValue,

    'Jaccard': intArea.divide(unionValue)

  });

}


var pairs = [

  ['Biodiversity', 'Biodiversity_Carbon'],

  ['Biodiversity', 'Biodiversity_Water'],

  ['Biodiversity', 'Combined'],

  ['Biodiversity_Carbon', 'Biodiversity_Water'],

  ['Biodiversity_Carbon', 'Combined'],

  ['Biodiversity_Water', 'Combined']

];


var jaccardResults = ee.FeatureCollection(

  pairs.map(function(pair) {

    return calculateJaccard(

      scenarios[pair[0]],

      scenarios[pair[1]],

      pair[0],

      pair[1]

    );

  })

);


print('Jaccard similarity results',
  jaccardResults);


Export.table.toDrive({

  collection: jaccardResults,

  description: '02_Jaccard_Scenario_Comparison',

  folder: CONFIG.exportFolder,

  fileNamePrefix: 'Jaccard_Scenario_Comparison',

  fileFormat: 'CSV'

});


// =============================================================
// SECTION 13. PROVINCE-LEVEL STATISTICS
// =============================================================

// Global top 10% combined priority.

var combinedTop10 = globalPriority.Combined[10];

var validAreaBand = areaImage

  .updateMask(commonMask)

  .rename('Valid_Area_km2');


var priorityAreaBand = areaImage

  .updateMask(combinedTop10)

  .rename('Priority_Area_km2');


var provinceStatsImage = validAreaBand

  .addBands(priorityAreaBand);


function calculateAdministrativeStats(
  boundaries,
  level
) {

  var results = provinceStatsImage.reduceRegions({

    collection: boundaries,

    reducer: ee.Reducer.sum(),

    scale: CONFIG.scale,

    crs: combined.projection(),

    tileScale: CONFIG.tileScale

  });


  results = results.map(function(feature) {

    var total = ee.Number(

      ee.Algorithms.If(

        feature.get('Valid_Area_km2'),

        feature.get('Valid_Area_km2'),

        0

      )

    );


    var priority = ee.Number(

      ee.Algorithms.If(

        feature.get('Priority_Area_km2'),

        feature.get('Priority_Area_km2'),

        0

      )

    );


    var percentage = ee.Algorithms.If(

      total.gt(0),

      priority.divide(total).multiply(100),

      null

    );


    return feature.set({

      'Administrative_Level': level,

      'Priority_Percentage': percentage

    });

  });


  return results;

}


var provinceResults = calculateAdministrativeStats(

  provinces,

  'Province'

);


print('Province priority statistics',
  provinceResults);


Export.table.toDrive({

  collection: provinceResults,

  description: '03_Province_Priority_Statistics',

  folder: CONFIG.exportFolder,

  fileNamePrefix: 'Province_Priority_Statistics',

  fileFormat: 'CSV'

});


// =============================================================
// SECTION 14. DISTRICT-LEVEL STATISTICS
// =============================================================

var districtResults = calculateAdministrativeStats(

  districts,

  'District'

);


print('District priority statistics',
  districtResults);


Export.table.toDrive({

  collection: districtResults,

  description: '04_District_Priority_Statistics',

  folder: CONFIG.exportFolder,

  fileNamePrefix: 'District_Priority_Statistics',

  fileFormat: 'CSV'

});


// =============================================================
// SECTION 15. PROTECTED AREA GAP ANALYSIS
// =============================================================

// Rasterize protected area polygons.

var protectedMask = ee.Image(0)

  .byte()

  .paint(protectedAreas, 1)

  .rename('Protected')

  .clip(roi);


Map.addLayer(

  protectedMask.selfMask(),

  {palette: ['00AEEF']},

  'Protected Areas',

  false

);


// Priority inside protected areas.

var insidePA = combinedTop10

  .and(protectedMask.eq(1))

  .updateMask(commonMask)

  .rename('Priority_Inside_PA');


// Priority outside protected areas.

var outsidePA = combinedTop10

  .and(protectedMask.eq(0))

  .updateMask(commonMask)

  .rename('Priority_Outside_PA');


Map.addLayer(

  insidePA.selfMask(),

  {palette: ['00FF00']},

  'Priority Inside Protected Areas',

  false

);


Map.addLayer(

  outsidePA.selfMask(),

  {palette: ['FF0000']},

  'Priority Outside Protected Areas',

  false

);


// Calculate areas.

function areaOfMask(mask, label) {

  var result = areaImage

    .updateMask(mask)

    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry: roi,

      scale: CONFIG.scale,

      maxPixels: CONFIG.maxPixels,

      tileScale: CONFIG.tileScale,

      crs: combined.projection()

    });


  return ee.Feature(null, {

    'Category': label,

    'Area_km2': result.get('Area_km2')

  });

}


var protectedGapResults = ee.FeatureCollection([

  areaOfMask(insidePA, 'Inside Protected Areas'),

  areaOfMask(outsidePA, 'Outside Protected Areas')

]);


print('Protected area gap results',
  protectedGapResults);


Export.table.toDrive({

  collection: protectedGapResults,

  description: '05_Protected_Area_Gap_Statistics',

  folder: CONFIG.exportFolder,

  fileNamePrefix: 'Protected_Area_Gap_Statistics',

  fileFormat: 'CSV'

});


// =============================================================
// SECTION 16. ELEVATION ANALYSIS
// =============================================================

// MERIT DEM has approximately 90 m resolution.

var dem = ee.Image('MERIT/DEM/v1_0_3')

  .select('dem')

  .clip(roi);


// Aggregate elevation to the NatureMap grid.

var demAtAnalysisScale = dem

  .reduceResolution({

    reducer: ee.Reducer.mean(),

    maxPixels: 65536

  })

  .reproject({

    crs: combined.projection()

  });


// Elevation zones.

var elevationClass = ee.Image(0)

  .where(demAtAnalysisScale.lt(500), 1)

  .where(

    demAtAnalysisScale.gte(500)

      .and(demAtAnalysisScale.lt(1000)), 2

  )

  .where(

    demAtAnalysisScale.gte(1000)

      .and(demAtAnalysisScale.lt(2000)), 3

  )

  .where(

    demAtAnalysisScale.gte(2000)

      .and(demAtAnalysisScale.lt(3000)), 4

  )

  .where(

    demAtAnalysisScale.gte(3000)

      .and(demAtAnalysisScale.lt(4000)), 5

  )

  .where(demAtAnalysisScale.gte(4000), 6)

  .rename('Elevation_Class')

  .updateMask(demAtAnalysisScale.mask())

  .updateMask(commonMask);


Map.addLayer(

  elevationClass,

  {

    min: 1,

    max: 6,

    palette: [

      'ffffcc',

      'c2e699',

      '78c679',

      '31a354',

      '3182bd',

      '253494'

    ]

  },

  'Elevation Zones',

  false

);


// Calculate area by elevation class.

var elevationGroupedImage = areaImage

  .updateMask(combinedTop10)

  .rename('Area_km2')

  .addBands(elevationClass);


var elevationGrouped = elevationGroupedImage.reduceRegion({

  reducer: ee.Reducer.sum().group({

    groupField: 1,

    groupName: 'Elevation_Class'

  }),

  geometry: roi,

  scale: CONFIG.scale,

  crs: combined.projection(),

  maxPixels: CONFIG.maxPixels,

  tileScale: CONFIG.tileScale

});


print('Elevation priority area groups',
  elevationGrouped);


var elevationGroupList = ee.List(

  elevationGrouped.get('groups')

);


var elevationResults = ee.FeatureCollection(

  elevationGroupList.map(function(item) {

    return ee.Feature(null, ee.Dictionary(item));

  })

);


Export.table.toDrive({

  collection: elevationResults,

  description: '06_Elevation_Priority_Statistics',

  folder: CONFIG.exportFolder,

  fileNamePrefix: 'Elevation_Priority_Statistics',

  fileFormat: 'CSV'

});


// =============================================================
// SECTION 17. LAND COVER ANALYSIS
// =============================================================

// MODIS annual land-cover classification.
// IGBP classification, 500 m resolution.

var landCoverCollection = ee.ImageCollection(

  'MODIS/061/MCD12Q1'

).filterDate(

  CONFIG.landCoverYear + '-01-01',

  (CONFIG.landCoverYear + 1) + '-01-01'

);


var landCover = landCoverCollection

  .first()

  .select('LC_Type1')

  .clip(roi);


// Aggregate land cover to the NatureMap analysis grid.
// Mode identifies the most frequent land-cover class.

var landCoverAtAnalysisScale = landCover

  .reduceResolution({

    reducer: ee.Reducer.mode(),

    maxPixels: 1024

  })

  .reproject({

    crs: combined.projection()

  })

  .rename('Land_Cover')

  .updateMask(commonMask);


Map.addLayer(

  landCoverAtAnalysisScale,

  {

    min: 1,

    max: 17,

    palette: [

      '05450a',

      '086a10',

      '54a708',

      '78d203',

      '009900',

      'c6b044',

      'dcd159',

      'dade48',

      'fbff13',

      'b6ff05',

      '27ff87',

      'c24f44',

      'a5a5a5',

      'ff6d4c',

      '69fff8',

      'f9ffa4',

      '1c0dff'

    ]

  },

  'MODIS Land Cover',

  false

);


// Land-cover area in combined global top 10%.

var landCoverGroupedImage = areaImage

  .updateMask(combinedTop10)

  .rename('Area_km2')

  .addBands(landCoverAtAnalysisScale);


var landCoverGrouped = landCoverGroupedImage.reduceRegion({

  reducer: ee.Reducer.sum().group({

    groupField: 1,

    groupName: 'Land_Cover_Class'

  }),

  geometry: roi,

  scale: CONFIG.scale,

  crs: combined.projection(),

  maxPixels: CONFIG.maxPixels,

  tileScale: CONFIG.tileScale

});


print('Land cover priority area groups',
  landCoverGrouped);


var landCoverGroupList = ee.List(

  landCoverGrouped.get('groups')

);


var landCoverResults = ee.FeatureCollection(

  landCoverGroupList.map(function(item) {

    return ee.Feature(null, ee.Dictionary(item));

  })

);


Export.table.toDrive({

  collection: landCoverResults,

  description: '07_LandCover_Priority_Statistics',

  folder: CONFIG.exportFolder,

  fileNamePrefix: 'LandCover_Priority_Statistics',

  fileFormat: 'CSV'

});


// =============================================================
// SECTION 18. MULTI-BENEFIT PRIORITY EXPORTS
// =============================================================


// Function to export raster layers.

function exportRaster(image, name, fileName) {

  Export.image.toDrive({

    image: image,

    description: name,

    folder: CONFIG.exportFolder,

    fileNamePrefix: fileName,

    region: roi,

    scale: CONFIG.scale,

    crs: combined.projection().crs(),

    maxPixels: CONFIG.maxPixels,

    fileFormat: 'GeoTIFF'

  });

}


// Export all four ranking layers.

exportRaster(

  biodiversity,

  '08_Biodiversity_Ranking',

  'Biodiversity_Ranking'

);


exportRaster(

  biodiversityCarbon,

  '09_Biodiversity_Carbon_Ranking',

  'Biodiversity_Carbon_Ranking'

);


exportRaster(

  biodiversityWater,

  '10_Biodiversity_Water_Ranking',

  'Biodiversity_Water_Ranking'

);


exportRaster(

  combined,

  '11_Combined_Ranking',

  'Combined_Ranking'

);


// =============================================================
// SECTION 19. PRIORITY MASK EXPORTS
// =============================================================

exportRaster(

  combinedTop10.toByte(),

  '12_Global_Top10',

  'Global_Top10'

);


exportRaster(

  globalPriority.Combined[20].toByte(),

  '13_Global_Top20',

  'Global_Top20'

);


exportRaster(

  globalPriority.Combined[30].toByte(),

  '14_Global_Top30',

  'Global_Top30'

);


exportRaster(

  globalPriority.Combined[50].toByte(),

  '15_Global_Top50',

  'Global_Top50'

);


// Nepal-specific top 10%.

exportRaster(

  nationalPriority[10].toByte(),

  '16_Nepal_Top10',

  'Nepal_Specific_Top10'

);


// =============================================================
// SECTION 20. AGREEMENT AND RANK CHANGE EXPORTS
// =============================================================

exportRaster(

  agreement.toByte(),

  '17_Scenario_Agreement',

  'Scenario_Agreement'

);


exportRaster(

  allFour.toByte(),

  '18_All_Four_Scenarios',

  'All_Four_Scenarios'

);


exportRaster(

  rankChange,

  '19_Rank_Change',

  'Rank_Change'

);


exportRaster(

  absoluteRankChange,

  '20_Absolute_Rank_Change',

  'Absolute_Rank_Change'

);


// =============================================================
// SECTION 21. PROTECTED AREA EXPORTS
// =============================================================

exportRaster(

  insidePA.toByte(),

  '21_Priority_Inside_PA',

  'Priority_Inside_Protected_Areas'

);


exportRaster(

  outsidePA.toByte(),

  '22_Priority_Outside_PA',

  'Priority_Outside_Protected_Areas'

);


// =============================================================
// SECTION 22. ELEVATION AND LAND COVER EXPORTS
// =============================================================

exportRaster(

  demAtAnalysisScale,

  '23_Elevation_Analysis_Grid',

  'Elevation_Analysis_Grid'

);


exportRaster(

  elevationClass.toByte(),

  '24_Elevation_Classes',

  'Elevation_Classes'

);


exportRaster(

  landCoverAtAnalysisScale.toByte(),

  '25_Land_Cover_Analysis_Grid',

  'Land_Cover_Analysis_Grid'

);


// =============================================================
// SECTION 23. FINAL SUMMARY
// =============================================================

print('======================================');

print('NEPAL NATUREMAP ANALYSIS COMPLETED');

print('======================================');

print('Study area:', nepal);

print('Scenario names:', scenarioNames);

print('National priority statistics:',
  nationalAreaResults);

print('Scenario agreement:',
  agreement);

print('Jaccard similarity:',
  jaccardResults);

print('Province statistics:',
  provinceResults);

print('District statistics:',
  districtResults);

print('Protected area gap:',
  protectedGapResults);

print('Elevation statistics:',
  elevationResults);

print('Land cover statistics:',
  landCoverResults);

print('======================================');

print('Open the Tasks tab to run the exports.');

print('======================================');
