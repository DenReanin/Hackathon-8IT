// Posiciones transcritas de la hoja rectificada, en las mismas unidades que el plano.
const referencias = {
  saneamiento: {
    cruces: [
      {id:'oscar-espla', nombre:'Óscar Esplá', centro:[397,677]},
      {id:'churruca', nombre:'Churruca', centro:[640,677]}
    ],
    centro:[490,670], extension:[365,265],
    senales:[
      [0,350,616],[1,378,629],[2,326,658],[3,355,674],
      [4,384,730],[5,378,759],[6,370,789],[7,437,572],
      [8,637,553],[9,638,582],[10,626,782],[11,416,676]
    ],
    panel:[[395,665],[390,684]],
    jersey:[[[620,671],[620,684]]],
    puntos:[
      ['Industria y Medio Ambiente',576,622],['Seguridad Social',695,765],
      ['Economía y Hacienda',561,778]
    ],
    texto:'En Óscar Esplá aparecen tres señales de obras, tres límites de 20, una restricción de giro, una flecha de dirección obligatoria y un panel de balizamiento. En Churruca figuran obras y límite de 20. Se dibujan dos discos amarillos con bandas negras en los accesos y una barrera New Jersey en la cabecera de Churruca.'
  },
  abastecimiento: {
    cruces:[
      {id:'pintor-aparicio',nombre:'Pintor Aparicio',centro:[924,677]},
      {id:'portugal',nombre:'Portugal',centro:[1236,681]}
    ],
    centro:[1098,688], extension:[415,275],
    senales:[[13,943,582],[14,947,738],[15,948,767],[16,1279,687],[17,1223,815]],
    panel:[[939,695],[957,678]],
    jersey:[[[939,694],[953,677],[963,674],[1204,674],[1219,681]]],
    marcas:[[922,633],[923,717]],
    puntos:[['San Pascual · Capuchinos',853,614],['Vado particular',1344,654],['Garaje Cartago',1360,710]],
    texto:'En Pintor Aparicio figuran una señal de obras, límite de 20 y un panel de balizamiento. El plano dibuja tres discos amarillos con bandas negras en los accesos y barreras New Jersey junto al tajo. La parroquia de San Pascual está en Reyes Católicos, 36. Hacia Portugal se rotulan un vado particular y el garaje Cartago.'
  }
};
