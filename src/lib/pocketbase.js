import PocketBase from 'pocketbase'

// Cambia la URL si usas otro host/puerto o configúrala vía Vite env `VITE_PB_URL`
const PB_URL = import.meta.env.VITE_PB_URL || 'https://4s03g16x-8090.uks1.devtunnels.ms/'

export const pb = new PocketBase(PB_URL)

export default pb
