import api from './index'

export const exportar = () => api.get('/backup/exportar')

/** Diz o que entraria e o que já existe, sem gravar nada. */
export const previa = (data) => api.post('/backup/previa', data)

export const importar = (data, pularRepetidos = true) =>
  api.post('/backup/importar', data, { params: { pularRepetidos } })
