// [luz, sombra] por parte: el sombreado son dos colores elegidos a mano, no un color oscurecido.
export const COLORES = {
  saco: ['#46508c', '#151936'], sacoD: ['#0b0c15', '#040508'], forro: ['#0a0b12', '#050609'], capucha: ['#343b66', '#13152b'], oreja: ['#4a5494', '#171a38'], hocico: ['#6a749f', '#262b4a'], nariz: ['#c3cdd6', '#59637a'], ojo: ['#ffffff', '#ffffff'], pupila: ['#05060a', '#05060a'], diente: ['#fbfaf2', '#e4e0d2'], cono: ['#fbfaf2', '#aab6c4'], conoI: ['#fbfaf2', '#9aa7b6'], cinta: ['#8b9797', '#6d797b'], collar: ['#e01c33', '#8c0f22'], pant: ['#383f6e', '#13162e'], bota: ['#30365a', '#101226'], suela: ['#f4f3ea', '#aab4b5'], puntera: ['#dfe4e0', '#8b979a'], cordon: ['#e01c33', '#a81226'], venda: ['#eeeade', '#9ba6a7'], guante: ['#e01c33', '#7a0c1d'], garra: ['#fbfaf2', '#c9d0cf'], correa: ['#ec2038', '#9c1024'], acero: ['#eef3f0', '#7d8c90'], broche: ['#ec2038', '#9c1024'], botonS: ['#eef3f0', '#7d8c90'], lenguaS: ['#f04a5c', '#a3142b'],
  mano: ['#d2de2f', '#56661a'], una: ['#2c3036', '#07080b'], boca: ['#4a0a12', '#120205'], labio: ['#b8323a', '#4a0711'], dienteE: ['#f0e2bd', '#8a6a42'], lengua: ['#e25562', '#6d0f20'], punho: ['#8ea09c', '#26333f'], botonM: ['#dfe6df', '#4b5a5c'], cadena: ['#dfe6df', '#4b5a5c'], grillete: ['#dfe6df', '#4b5a5c'],
};
// Las manos chicas son La Mano con otra piel: comparten las poses y se distinguen por color y silueta.
export const PIEL = {
  mano: {}, manita: { mano: ['#e8a24a', '#7a3414'], punho: ['#5a6f8e', '#1c2440'], una: ['#3a1c18', '#120606'] },
  dedo: { mano: ['#e07ab0', '#6a1f52'], punho: ['#f0e6d2', '#8a7f92'], una: ['#ec2038', '#7a0c1d'] }, puno: { mano: ['#8f9fc4', '#30385f'], punho: ['#a81f38', '#4a0a1c'], una: ['#dfe6df', '#6b7a86'] },
};
