// Proporciones ilustrativas, en unidades gráficas del plano. Sustituir al recibir cotas.
const perfilValla = {
  longitud: 19,
  altura: 4.4,
  zocalo: 0.75,
  semianchoPie: 1.25,
  barrotes: 8
};

// Enlaces públicos que comparta el equipo. Un valor vacío mantiene el acceso oculto.
const enlacesWhatsApp = {
  comunidad: 'https://chat.whatsapp.com/CLErEbi9j5v0rEZr1k0rEu',
  incidencias: '',
  chatGeneral: '',
  canalObras: '',
  canalGeneral: ''
};

// Posiciones transcritas de la hoja rectificada, en las mismas unidades que el plano.
const referencias = {
  saneamiento: {
    ladosModulares:[0,1,2,3],
    centro:[514,675], extension:[300,140],
    senales:[
      ['obras',350,616],['limite',378,629],['obras',326,658],['limite',355,674],
      ['giro',384,730],['limite',378,759],['obras',370,789],['disco',437,572],
      ['obras',637,553],['limite',638,582],['disco',626,782],['direccion',416,676]
    ],
    panel:[
      [[403.93,662.91],[406.47,663.41],[404.68,672.41],[402.13,671.91]],
      [[401.33,675.83],[403.88,676.32],[402.08,685.32],[399.54,684.83]],
      [[392.26,660.82],[398.08,658.88],[397.43,662.11],[391.5,664.24]],
      [[390.86,667.46],[396.79,665.34],[396.33,668.68],[390.21,670.69]],
      [[389.56,673.92],[395.56,672.1],[394.91,675.33],[388.91,677.14]],
      [[388.34,680.68],[394.27,678.55],[393.62,681.78],[387.69,683.91]],
      [[397.43,662.11],[398.08,658.88],[402.82,663.03],[402.17,666.25]],
      [[396.33,668.68],[396.79,665.34],[401.53,669.49],[400.88,672.71]],
      [[394.91,675.33],[395.56,672.1],[400.3,676.24],[399.66,679.47]],
      [[393.62,681.78],[394.27,678.55],[399.01,682.7],[398.37,685.93]]
    ],
    barreras:[
      [[620.16,667.27],[622.55,667.16],[622.85,673.54],[620.27,673.53]],
      [[620.46,677.52],[623.04,677.52],[623.15,683.79],[620.45,683.98]]
    ],
    puntos:[
      ['Industria y Medio Ambiente',576,622],['Seguridad Social',695,765],
      ['Economía y Hacienda',561,778]
    ],
    recorrido:[
      'El plano marca un paso a pie por cada lado de la zona de obra, a lo largo de Reyes Católicos entre Óscar Esplá y Churruca.',
      'Junto a Óscar Esplá y junto a Churruca, el plano dibuja un tramo transversal que une ambos lados.',
      'En Churruca el itinerario gira y se prolonga por Churruca a ambos lados del cruce.'
    ],
    estado: 'Entre Óscar Esplá y Churruca, el plano dibuja un recorrido a pie a cada lado de la obra de saneamiento. Está pendiente comprobar en calle si ambos pasos están disponibles.',
    texto:'En Óscar Esplá hay señales de obras, límite de 20 km/h, dirección obligatoria y restricción de giro. En Churruca aparecen señales de obras, límite de 20 km/h y dos piezas de barrera de hormigón.'
  },
  abastecimiento: {
    // El lado largo opuesto al itinerario ya está delimitado por la New Jersey documentada.
    ladosModulares:[1,2,3],
    centro:[1079,684], extension:[332,140],
    senales:[['disco',943,582],['limite',947,738],['obras',948,767],['disco',1279,687],['disco',1223,815]],
    panel:[
      [[933.62,688.7],[936.43,687.03],[941.97,689.84],[939.16,691.51]],
      [[939.16,691.51],[941.97,689.84],[942.39,696.04],[939.46,697.89]],
      [[939.17,685.06],[941.98,683.39],[947.53,686.2],[944.9,687.98]],
      [[944.9,687.98],[947.53,686.2],[947.94,692.39],[945.01,694.25]],
      [[944.9,681.52],[947.72,679.85],[953.26,682.67],[950.45,684.34]],
      [[950.45,684.34],[953.26,682.67],[953.67,688.86],[950.75,690.72]],
      [[950.45,677.88],[953.26,676.21],[958.81,679.02],[956.19,680.81]],
      [[956.19,680.81],[958.81,679.02],[959.22,685.22],[956.29,687.08]]
    ],
    barreras:[
      [[943.62,678.94],[944.94,681.03],[940.46,683.76],[939.24,681.48]],
      [[951.44,674.09],[952.77,676.17],[948.28,678.91],[946.96,676.81]],
      [[952.05,673.93],[961.39,673.87],[961.39,676.44],[952.05,676.51]],
      [[965.38,673.68],[973.32,673.79],[973.32,676.37],[965.38,676.26]],
      [[977.2,673.8],[985.25,673.73],[985.25,676.31],[977.38,676.49]],
      [[989.31,673.84],[997.17,673.66],[997.17,676.24],[989.31,676.43]],
      [[1001.24,673.77],[1009.1,673.59],[1009.29,676.29],[1001.23,676.36]],
      [[1013.16,673.71],[1021.1,673.82],[1021.1,676.41],[1013.16,676.29]],
      [[1025.09,673.64],[1033.03,673.76],[1033.03,676.34],[1025.09,676.22]],
      [[1037.02,673.57],[1044.96,673.69],[1044.95,676.27],[1037.02,676.15]],
      [[1048.94,673.5],[1056.88,673.62],[1056.88,676.21],[1048.94,676.08]],
      [[1060.76,673.62],[1068.81,673.55],[1068.81,676.13],[1060.75,676.21]],
      [[1072.68,673.55],[1080.74,673.48],[1080.74,676.06],[1072.87,676.25]],
      [[1084.8,673.6],[1092.66,673.41],[1092.66,676.0],[1084.8,676.18]],
      [[1096.73,673.53],[1104.59,673.35],[1104.78,676.04],[1096.72,676.11]],
      [[1108.66,673.46],[1116.71,673.39],[1116.7,675.98],[1108.65,676.05]],
      [[1120.58,673.39],[1128.63,673.32],[1128.63,675.91],[1120.58,675.98]],
      [[1132.51,673.33],[1140.56,673.26],[1140.44,676.03],[1132.51,675.91]],
      [[1144.43,673.25],[1152.37,673.37],[1152.37,675.96],[1144.43,675.84]],
      [[1156.36,673.19],[1164.3,673.31],[1164.3,675.89],[1156.36,675.77]],
      [[1168.29,673.12],[1176.22,673.24],[1176.22,675.82],[1168.28,675.7]],
      [[1180.22,673.05],[1188.15,673.17],[1188.15,675.75],[1180.1,675.82]],
      [[1192.03,673.17],[1201.56,673.21],[1201.56,675.8],[1192.02,675.75]],
      [[1200.88,675.65],[1202.05,673.26],[1209.35,676.6],[1208.36,679.11]],
      [[1211.7,680.86],[1212.88,678.47],[1220.36,681.92],[1219.18,684.32]]
    ],
    marcas:[[922,633],[923,717]],
    puntos:[['San Pascual · Capuchinos',853,614],['Vado particular',1344,654],['Garaje Cartago',1360,710]],
    recorrido:[
      'Entre Pintor Aparicio y Portugal, el paso a pie discurre por un lado de la obra, junto a la acera.',
      'Al llegar a Portugal, el itinerario gira hacia esa calle. El plano dibuja también un ramal hacia el otro lado de Reyes Católicos cerca de ese cruce.'
    ],
    estado: 'Entre Pintor Aparicio y Portugal, el plano dibuja un recorrido a pie junto a la obra de abastecimiento. Está pendiente comprobar en calle si ese paso y los cruces de Pintor Aparicio están disponibles.',
    texto:'En Pintor Aparicio aparecen señales de obras y límite de 20 km/h. El lado de la obra opuesto al itinerario tiene barreras de hormigón. La parroquia de San Pascual está en Reyes Católicos, 36, cerca de Pintor Aparicio. Hacia Portugal, el plano señala un acceso de vehículos y el garaje Cartago.'
  }
};
