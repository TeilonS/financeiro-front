import { useState } from 'react'
import { FileUp, FileDown, Loader2, AlertTriangle, ShieldCheck } from 'lucide-react'
import * as backupApi from '../api/backup'
import { fmt, formatDate } from '../utils/formatters'
import toast from 'react-hot-toast'

export default function Backup() {
  const [loading, setLoading] = useState(false)
  const [pendente, setPendente] = useState(null)
  const [avisos, setAvisos] = useState([])

  async function handleExport() {
    setLoading(true)
    try {
      const res = await backupApi.exportar()
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `backup-financeiro-${new Date().toISOString().split('T')[0]}.json`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success('Backup exportado com sucesso!')
    } catch { toast.error('Erro ao exportar backup.') }
    finally { setLoading(false) }
  }

  // Importar soma ao que já existe. Sem conferir antes, o mesmo arquivo
  // importado duas vezes dobra os lançamentos em silêncio. Por isso a tela
  // agora pede a prévia ao servidor e só grava depois que a pessoa olha.
  function handleArquivoEscolhido(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setAvisos([])
    setLoading(true)
    const reader = new FileReader()
    reader.onload = async (event) => {
      let dados
      try {
        dados = JSON.parse(event.target.result)
      } catch {
        toast.error('Não consegui ler o arquivo. Ele precisa ser um backup em JSON.')
        setLoading(false)
        return
      }
      try {
        const { data } = await backupApi.previa(dados)
        setPendente({ dados, previa: data })
      } catch (err) {
        toast.error(err.response?.data?.mensagem || 'Não consegui conferir o arquivo. Verifique o formato.')
      } finally { setLoading(false) }
    }
    reader.onerror = () => { toast.error('Não consegui ler o arquivo.'); setLoading(false) }
    reader.readAsText(file)
  }

  async function confirmarImportacao(pularRepetidos) {
    if (!pendente) return
    setLoading(true)
    try {
      const { data } = await backupApi.importar(pendente.dados, pularRepetidos)
      const partes = []
      if (data.categorias) partes.push(`${data.categorias} categoria(s)`)
      if (data.lancamentos) partes.push(`${data.lancamentos} lançamento(s)`)
      if (data.orcamentos) partes.push(`${data.orcamentos} orçamento(s)`)
      if (data.cartoes) partes.push(`${data.cartoes} cartão(ões)`)
      if (data.recorrencias) partes.push(`${data.recorrencias} recorrência(s)`)
      if (data.investimentos) partes.push(`${data.investimentos} investimento(s)`)
      if (data.saldosMensais) partes.push(`${data.saldosMensais} saldo(s) mensal(is)`)
      if (data.proventos) partes.push(`${data.proventos} provento(s)`)
      if (data.regrasCategorizacao) partes.push(`${data.regrasCategorizacao} regra(s) aprendida(s)`)
      toast.success(partes.length ? `Importado: ${partes.join(', ')}.` : 'Nada novo para importar.')
      if (data.lancamentosPulados) {
        toast(`${data.lancamentosPulados} lançamento(s) já estavam na conta e não entraram de novo.`, { icon: 'ℹ️' })
      }
      // O que o servidor não conseguiu gravar fica na tela, não num toast que
      // some em três segundos: é a única pista de que algo do arquivo se perdeu.
      setAvisos(data.avisos || [])
      setPendente(null)
    } catch (err) {
      toast.error(err.response?.data?.mensagem || 'Erro ao importar.')
    } finally { setLoading(false) }
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto min-h-screen transition-colors duration-300">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">Backup</h1>
        <p className="text-zinc-500 text-sm mt-2">Exporte ou restaure todos os seus dados com segurança</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Exportar */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-white/5 p-8 flex items-start gap-6 shadow-sm shadow-zinc-200/50 dark:shadow-none">
          <div className="w-14 h-14 bg-primary-500/10 rounded-2xl flex items-center justify-center shrink-0">
            <FileDown className="text-primary-500" size={28} />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Exportar dados</h2>
            <p className="text-sm text-zinc-500 mt-1 mb-6">Baixa um arquivo JSON com todos os seus dados: categorias, lançamentos, orçamentos, cartões, recorrências, investimentos, saldos mensais, proventos e regras aprendidas.</p>
            <button onClick={handleExport} disabled={loading} className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2">
              {loading && <Loader2 size={16} className="animate-spin" />}
              Exportar backup
            </button>
          </div>
        </div>

        {/* Importar */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-white/5 p-8 flex items-start gap-6 shadow-sm shadow-zinc-200/50 dark:shadow-none">
          <div className="w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center shrink-0">
            <FileUp className="text-amber-500" size={28} />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Importar dados</h2>
            <p className="text-sm text-zinc-500 mt-1 mb-2">Restaura dados a partir de um arquivo de backup JSON exportado anteriormente.</p>
            <p className="text-xs text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1 mb-6">
              <AlertTriangle size={12} /> A importação soma ao que já existe. Você confere o que vai entrar antes de confirmar.
            </p>
            <label className="inline-flex bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer">
              Selecionar arquivo
              <input type="file" className="hidden" accept=".json" onChange={handleArquivoEscolhido} disabled={loading} />
            </label>

            {avisos.length > 0 && (
              <div className="mt-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl px-5 py-4">
                <p className="text-sm font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
                  <AlertTriangle size={14} /> Parte do arquivo não pôde ser importada
                </p>
                <ul className="mt-2 space-y-1 text-sm text-amber-700 dark:text-amber-400 list-disc list-inside">
                  {avisos.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-2">
                  Costuma acontecer quando o arquivo foi editado à mão ou veio de uma versão antiga incompleta.
                </p>
              </div>
            )}

            {pendente && (
              <div className="mt-6 border border-zinc-200 dark:border-zinc-700 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 bg-zinc-50 dark:bg-zinc-800/60">
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">O que este arquivo traz</p>
                  <ul className="mt-2 space-y-1 text-sm text-zinc-600 dark:text-zinc-300">
                    <li><strong>{pendente.previa.lancamentosNovos}</strong> de {pendente.previa.lancamentosNoArquivo} lançamento(s) entrariam</li>
                    <li><strong>{pendente.previa.categoriasNovas}</strong> de {pendente.previa.categoriasNoArquivo} categoria(s) entrariam</li>
                    <li><strong>{pendente.previa.orcamentosNovos}</strong> de {pendente.previa.orcamentosNoArquivo} orçamento(s) entrariam</li>
                  </ul>
                </div>

                {pendente.previa.repetidos?.length > 0 && (
                  <div className="border-t border-zinc-200 dark:border-zinc-700">
                    <div className="px-5 py-3 bg-amber-50 dark:bg-amber-900/20">
                      <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                        {pendente.previa.repetidos.length} lançamento(s) parecem já estar na sua conta
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                        Mesma descrição, valor, data e categoria. Confira: pode ser repetição de verdade,
                        ou duas compras iguais no mesmo dia.
                      </p>
                    </div>
                    <ul className="max-h-56 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
                      {pendente.previa.repetidos.map((r, i) => (
                        <li key={i} className="px-5 py-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                          <span className="text-zinc-700 dark:text-zinc-300 break-words min-w-0">
                            {r.descricao}
                            <span className="text-zinc-400 dark:text-zinc-500"> · {r.categoria}</span>
                          </span>
                          <span className="flex items-baseline gap-3 shrink-0">
                            <span className="text-zinc-500 dark:text-zinc-400">{formatDate(r.data)}</span>
                            <span className="font-medium text-zinc-900 dark:text-white">{fmt(r.valor)}</span>
                            <span className="text-xs text-zinc-400 dark:text-zinc-500">
                              arquivo {r.vezesNoArquivo}× · conta {r.vezesNaConta}×
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="px-5 py-4 flex flex-wrap gap-2 border-t border-zinc-200 dark:border-zinc-700">
                  <button onClick={() => confirmarImportacao(true)} disabled={loading}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-60 flex items-center gap-2">
                    {loading && <Loader2 size={14} className="animate-spin" />}
                    {pendente.previa.repetidos?.length > 0 ? 'Importar só o que falta' : 'Importar'}
                  </button>
                  {pendente.previa.repetidos?.length > 0 && (
                    <button onClick={() => confirmarImportacao(false)} disabled={loading}
                      className="border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-60">
                      Importar tudo, mesmo o repetido
                    </button>
                  )}
                  <button onClick={() => setPendente(null)} disabled={loading}
                    className="border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-4 py-2 rounded-xl text-sm font-medium">
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Segurança */}
        <div className="bg-zinc-100 dark:bg-zinc-800 rounded-3xl p-8 border border-zinc-200 dark:border-white/5">
           <div className="flex items-center gap-2 mb-4 text-zinc-900 dark:text-white">
              <ShieldCheck size={20} className="text-primary-500" />
              <h3 className="font-bold">O que é incluído no backup</h3>
           </div>
           <ul className="grid grid-cols-2 gap-y-2 gap-x-8">
              {['Categorias', 'Lançamentos', 'Orçamentos', 'Cartões', 'Recorrências', 'Investimentos', 'Saldos mensais', 'Proventos', 'Regras aprendidas'].map(item => (
                <li key={item} className="flex items-center gap-2 text-sm text-zinc-500">
                  <div className="w-1 h-1 rounded-full bg-primary-500" />
                  {item}
                </li>
              ))}
           </ul>
        </div>
      </div>
    </div>
  )
}
