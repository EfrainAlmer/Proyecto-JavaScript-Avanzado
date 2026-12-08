<script setup>
// FLUJO DE JHON · Vue → proxy de Vite → Express
//   ida:    GET   /api/citas?dni=12345678          (leer)
//   ida:    PATCH /api/citas/:id { estado: 'Cancelada' }  (escribir)
//   vuelta: 200 con la cita cancelada, o 409 si ya estaba atendida/cancelada (Express decide, no Vue)
// Después de escribir SIEMPRE se vuelve a leer: la verdad está en el servidor (regla del Lab 16).
import { computed, onMounted, ref } from 'vue';
import CitaFila from './CitaFila.vue';
import { cancelarCita, citasDe, listarMedicos, mensaje } from '../http.mjs';
import { fechaHora } from '../formato.js';

const dni = ref('12345678');
const citas = ref([]);
const nombres = ref(new Map());      // medicoId → nombre, para mostrar algo legible
const cargando = ref(false);
const guardando = ref('');           // id de la cita que se está cancelando
const errorLectura = ref('');      // falló el GET
const errorEscritura = ref('');    // falló el PATCH (se conserva aunque luego se vuelva a leer)
const aviso = ref('');

const dniValido = computed(() => /^\d{8}$/u.test(dni.value));
const activas = computed(() => citas.value.filter((c) => c.estado === 'Pendiente' || c.estado === 'Confirmada').length);

async function consultar() {
  if (!dniValido.value) return;
  cargando.value = true;
  errorLectura.value = '';
  try {
    citas.value = await citasDe(dni.value);
  } catch (e) {
    citas.value = [];
    errorLectura.value = mensaje(e);
  } finally {
    cargando.value = false;
  }
}

async function cancelar(id) {
  if (guardando.value) return;      // un solo PATCH a la vez
  guardando.value = id;
  aviso.value = '';
  errorEscritura.value = '';
  try {
    const c = await cancelarCita(id);
    aviso.value = `Cita del ${fechaHora(c.fecha, c.hora)} cancelada.`;
  } catch (e) {
    // 409: alguien la atendió o canceló antes (otra pestaña, el médico en React…). No se reintenta.
    errorEscritura.value = `${mensaje(e)}. La lista se actualizó con el estado real.`;
  } finally {
    await consultar();
    guardando.value = '';
  }
}

onMounted(async () => {
  listarMedicos().then((ms) => { nombres.value = new Map(ms.map((m) => [m.id, m.nombre])); }, () => undefined);
  await consultar();
});
</script>

<template>
  <section>
    <h1>Mis citas</h1>
    <form class="filtros" @submit.prevent="aviso = ''; errorEscritura = ''; consultar()">
      <label>DNI del paciente
        <input v-model.trim="dni" name="dni" inputmode="numeric" maxlength="8" />
      </label>
      <button type="submit" class="btn" :disabled="!dniValido || cargando">Consultar</button>
    </form>

    <p v-if="!dniValido" class="err">El DNI debe tener 8 dígitos.</p>
    <p v-if="aviso" role="status" class="ok">{{ aviso }}</p>
    <p v-if="errorEscritura" role="alert" class="err">{{ errorEscritura }}</p>
    <p v-if="errorLectura" role="alert" class="err">{{ errorLectura }}</p>
    <p v-if="cargando" role="status">Consultando a Express…</p>
    <template v-else-if="!errorLectura">
      <p class="sub">{{ citas.length }} {{ citas.length === 1 ? 'cita' : 'citas' }} · {{ activas }} {{ activas === 1 ? 'se puede' : 'se pueden' }} cancelar.</p>
      <ul class="lista">
        <CitaFila v-for="c in citas" :key="c.id" :cita="c" :medico="nombres.get(c.medicoId)"
          :ocupado="guardando !== ''" @cancelar="cancelar" />
      </ul>
    </template>
  </section>
</template>
