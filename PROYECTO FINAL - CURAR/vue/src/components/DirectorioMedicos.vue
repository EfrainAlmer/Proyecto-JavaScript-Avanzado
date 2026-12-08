<script setup>
// FLUJO DE OMAR · Vue → proxy de Vite → Express GET /api/medicos?especialidad=
// La especialidad se filtra en el SERVIDOR (nueva petición); el nombre, en el NAVEGADOR (computed, sin petición).
import { computed, onMounted, ref, watch } from 'vue';
import MedicoCard from './MedicoCard.vue';
import { listarMedicos, mensaje } from '../http.mjs';
import { sinTildes } from '../formato.js';

const ESPECIALIDADES = ['Medicina General', 'Pediatría', 'Cardiología', 'Ginecología', 'Geriatría'];
const POR_PAGINA = 12;

const especialidad = ref('');   // v-model del select → viaja a Express
const busqueda = ref('');       // v-model del input → solo filtra lo que ya llegó
const medicos = ref([]);        // última respuesta de Express
const cargando = ref(false);
const error = ref('');
const limite = ref(POR_PAGINA);
let enCurso = null;             // AbortController de la petición anterior

const filtrados = computed(() => {
  const q = sinTildes(busqueda.value);
  return medicos.value.filter((m) => sinTildes(m.nombre).includes(q));
});
const visibles = computed(() => filtrados.value.slice(0, limite.value));

async function cargar() {
  enCurso?.abort();             // si cambias rápido de especialidad, la respuesta vieja no pisa a la nueva
  const control = new AbortController();
  enCurso = control;
  cargando.value = true;
  error.value = '';
  try {
    medicos.value = await listarMedicos(especialidad.value, { signal: control.signal });
  } catch (e) {
    if (control.signal.aborted) return;
    medicos.value = [];
    error.value = mensaje(e);
  } finally {
    if (enCurso === control) cargando.value = false;
  }
}

watch(especialidad, cargar);                               // cambia el select → nueva ida y vuelta a Express
watch([especialidad, busqueda], () => { limite.value = POR_PAGINA; });
onMounted(cargar);
</script>

<template>
  <section>
    <h1>Directorio de médicos</h1>
    <div class="filtros">
      <label>Especialidad
        <select v-model="especialidad" name="especialidad">
          <option value="">Todas</option>
          <option v-for="e in ESPECIALIDADES" :key="e" :value="e">{{ e }}</option>
        </select>
      </label>
      <label>Buscar por nombre
        <input v-model="busqueda" type="search" name="busqueda" placeholder="Ej. Espinola" />
      </label>
    </div>

    <p v-if="cargando" role="status">Consultando a Express…</p>
    <p v-else-if="error" role="alert" class="err">{{ error }}</p>
    <template v-else>
      <p class="sub">{{ filtrados.length }} {{ filtrados.length === 1 ? 'médico' : 'médicos' }}{{ especialidad ? ` de ${especialidad}` : '' }}. Se muestran {{ visibles.length }}.</p>
      <p v-if="filtrados.length === 0">Sin resultados.</p>
      <div class="tiles">
        <MedicoCard v-for="m in visibles" :key="m.id" :medico="m" />
      </div>
      <button v-if="visibles.length < filtrados.length" type="button" class="btn ghost mas"
        @click="limite += POR_PAGINA">Mostrar más</button>
    </template>
  </section>
</template>
