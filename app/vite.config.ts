import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Chemins relatifs : l'application fonctionne quelle que soit l'adresse de publication
  // (ex : https://utilisateur.github.io/assistant-notariat/), grâce au routage par « # ».
  base: './',
})
