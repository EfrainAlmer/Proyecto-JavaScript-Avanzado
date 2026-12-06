<script setup>
// Una cita de la lista. Props hacia abajo, eventos hacia arriba: la fila NO llama a la API,
// solo avisa con emit('cancelar') y MisCitas decide. La confirmación "¿Seguro?" es estado local de la fila.
import { computed, ref } from 'vue';
import { fechaHora } from '../formato.js';

const props = defineProps({
  cita: { type: Object, required: true },
  medico: { type: String, default: '' },
  ocupado: { type: Boolean, default: false },
});
const emit = defineEmits(['cancelar']);

const preguntando = ref(false);
const cancelable = computed(() => props.cita.estado === 'Pendiente' || props.cita.estado === 'Confirmada');

function confirmar() {
  preguntando.value = false;
  emit('cancelar', props.cita.id);
}
</script>

<template>
  <li class="fila">
    <div>
      <strong>{{ fechaHora(cita.fecha, cita.hora) }}</strong>
      <p class="sub">{{ medico || cita.medicoId }}{{ cita.motivo ? ` · ${cita.motivo}` : '' }}</p>
    </div>
    <span class="estado" :class="cita.estado.toLowerCase()">{{ cita.estado }}</span>
    <div class="acc">
      <template v-if="cancelable">
        <template v-if="preguntando">
          <button type="button" class="btn rojo" :disabled="ocupado" @click="confirmar">Sí, cancelar</button>
          <button type="button" class="btn ghost" @click="preguntando = false">No</button>
        </template>
        <button v-else type="button" class="btn ghost" :disabled="ocupado" @click="preguntando = true">Cancelar</button>
      </template>
    </div>
  </li>
</template>
