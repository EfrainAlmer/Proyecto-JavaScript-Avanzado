<script setup>
// Tarjeta de un médico: recibe los datos por props y no llama a la API (patrón del Lab 16).
import { iniciales } from '../formato.js';

defineProps({ medico: { type: Object, required: true } });
</script>

<template>
  <article class="tile">
    <div class="tile-cab">
      <img v-if="medico.foto" :src="medico.foto" :alt="`Foto de ${medico.nombre}`" class="foto" />
      <span v-else class="foto ini" aria-hidden="true">{{ iniciales(medico.nombre) }}</span>
      <div>
        <h2>{{ medico.nombre }}</h2>
        <p class="sub">{{ medico.especialidad }} · {{ medico.centro }}</p>
      </div>
    </div>
    <p class="sub">★ {{ medico.calificacion.toFixed(1) }}</p>
    <ul class="horas" aria-label="Horario">
      <li v-for="h in medico.horario" :key="h">{{ h }}</li>
    </ul>
    <!-- Articulación entre clientes: la reserva se hace en el Curar de React, contra el mismo Express. -->
    <a class="btn ghost" :href="`http://127.0.0.1:5173/reservar?medicoId=${encodeURIComponent(medico.id)}`">Reservar en Curar</a>
  </article>
</template>
