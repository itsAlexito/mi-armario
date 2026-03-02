// Función auxiliar para iconos rápidos (Flaticon)
const icon = (id) => `https://cdn-icons-png.flaticon.com/512/${id}.png`;

export const initialWardrobe = {
  // Izquierda
  abrigos: [
    { name: "Gabardina", img: icon("2400/2400788") }, // Coat icon
    { name: "Cazadora", img: icon("2637/2637589") },  // Jacket
  ],
  otros: [
    { name: "Gorra", img: icon("2405/2405466") },     // Cap
    { name: "Reloj", img: icon("2888/2888989") },     // Watch
  ],

  // Centro (Principal)
  camisetas: [
    { name: "Camiseta Básica", img: icon("2589/2589998") }, // T-Shirt
    { name: "Polo Azul", img: icon("3628/3628038") },       // Polo
  ],
  pantalones: [
    { name: "Vaqueros", img: icon("2390/2390390") },        // Jeans
    { name: "Pantalón Corto", img: icon("2415/2415538") },  // Shorts
  ],
  zapatillas: [
    { name: "Sneakers", img: icon("2553/2553974") },        // Sneakers
    { name: "Botas", img: icon("292/292994") },             // Boots
  ],

  // Derecha
  sudaderas: [
    { name: "Hoodie", img: icon("343/343279") },            // Hoodie
    { name: "Jersey", img: icon("2290/2290372") },          // Sweater
  ],
  calcetines: [
    { name: "Blancos", img: icon("2558/2558012") },         // Socks
    { name: "Deportivos", img: icon("2806/2806253") },      // Socks
  ]
};