<script setup>
// Raíz del cliente Vue: solo elige qué vista mostrar. Cada vista habla con Express por su cuenta.
// Sin Vue Router (el Lab 16 lo deja como opcional): una pestaña es un ref.
import { ref } from 'vue';
import DirectorioMedicos from './components/DirectorioMedicos.vue';
import MisCitas from './components/MisCitas.vue';

const VISTAS = [
  { id: 'directorio', texto: 'Directorio de médicos' },
  { id: 'citas', texto: 'Mis citas' },
];
const vista = ref('directorio');
</script>

<template>
  <header class="cab">
    <div class="wrap cab-in">
      <span class="logo"><span class="cruz" aria-hidden="true">+</span>Curar</span>
      <nav role="tablist" aria-label="Vistas">
        <button v-for="v in VISTAS" :key="v.id" type="button" role="tab"
          :aria-selected="vista === v.id" :class="{ activa: vista === v.id }" @click="vista = v.id">{{ v.texto }}</button>
      </nav>
    </div>
  </header>
  <main class="wrap">
    <p class="eyebrow">Cliente Vue 3 · Express :3001</p>
    <DirectorioMedicos v-if="vista === 'directorio'" />
    <MisCitas v-else />
  </main>
</template>
