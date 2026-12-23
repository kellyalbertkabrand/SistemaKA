import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/Toast'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Login } from './pages/Login'
import { DemoStudio } from './pages/DemoStudio'
import { AdminPanel } from './pages/AdminPanel'
import { Raiz } from './pages/Raiz'
import { Studio } from './pages/Studio'
import { NotFound } from './pages/NotFound'
import { OrcamentoPublico } from './pages/publico/OrcamentoPublico'
import { ContratoPublico } from './pages/publico/ContratoPublico'
import { CadastroPublico } from './pages/publico/CadastroPublico'
import { CuidadoraCadastro } from './pages/publico/CuidadoraCadastro'
import { ProjetoPublico } from './pages/publico/ProjetoPublico'
import { FormularioPublico } from './pages/publico/FormularioPublico'
import { PortalVM } from './pages/publico/PortalVM'
import { PropostaDoc } from './pages/publico/PropostaDoc'
import { modeloPropostaPadrao } from './lib/gestao'
import { marcaDoHost } from './lib/host'

// Dev-only: /proposta-modelo mostra o layout da proposta com o modelo padrão.
function PropostaModeloDev() {
  return (
    <div className="pub-wrap" style={{ padding: '2rem 1rem' }}>
      <PropostaDoc
        dados={{
          titulo: 'Sistema Visual de Publicações da Marca',
          destinatario_nome: 'Larissa · Shape Design',
          criado_em: '2026-07-07T12:00:00.000Z',
          validade: '2026-08-06',
          proposta: { ...modeloPropostaPadrao(), cidade: 'Curitiba/PR' },
        }}
      />
    </div>
  )
}

// ENDEREÇO PRÓPRIO DA MARCA (ex.: conecta.kellyalbert.com.br).
// Neste endereço o app é SÓ o estúdio daquela marca: a raiz já abre o estúdio
// e nenhum caminho do painel da KA existe — apagar o que vem depois da barra
// volta para o estúdio, não para o sistema da KA.
function RotasDaMarca({ slug }: { slug: string }) {
  return (
    <Routes>
      <Route path="/" element={<DemoStudio slugFixo={slug} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  const marcaDesteEndereco = marcaDoHost()

  if (marcaDesteEndereco) {
    return (
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <RotasDaMarca slug={marcaDesteEndereco} />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    )
  }

  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
          {/* A RAIZ NÃO É O PAINEL (dez/2026). Quem recebe o link de um estúdio
              (".../conecta") e apaga o trecho depois da barra cai AQUI, numa
              página sem nada do negócio da KA — antes caía na gestão. O painel
              mora em /admin (lá embaixo). Ver pages/Raiz.tsx.

              O /ka é o ESTÚDIO da marca KA (rota dinâmica /:slug), igual ao
              /shapes. */}
          <Route path="/" element={<Raiz />} />

          {/* URLs LIMPAS de cada seção do painel (ex.: /clientes, /financeiro).
              O AdminPanel lê a seção do caminho. Ficam ANTES da rota dinâmica
              /:slug (marcas) para não serem confundidas com um slug de marca. */}
          {[
            'estudio',
            'clientes',
            'projetos',
            'orcamentos',
            'contratos',
            'cobrancas',
            'financeiro',
            'relatorios',
            'atividades',
            'cuidadoras',
            'formularios',
            'leads',
            'prospeccao',
            'funil',
            'lixeira',
          ].map((secao) => (
            <Route
              key={secao}
              path={`/${secao}`}
              element={
                <ProtectedRoute papel="admin">
                  <AdminPanel />
                </ProtectedRoute>
              }
            />
          ))}

          {/* Estúdio público por marca — ex.: /shapes, /ka (e alias /ver/:slug) */}
          <Route path="/ver/:slug" element={<DemoStudio />} />

          {/* Links públicos enviados ao cliente (por token) */}
          <Route path="/orcamento/:token" element={<OrcamentoPublico />} />
          <Route path="/contrato/:token" element={<ContratoPublico />} />
          <Route path="/cadastro" element={<CadastroPublico />} />

          {/* Cadastro público de cuidadora (controle pessoal da KA) */}
          <Route path="/cadastro-cuidadora" element={<CuidadoraCadastro />} />

          {/* Acompanhamento de projeto pelo cliente (tempo real, por token) */}
          <Route path="/projeto/:token" element={<ProjetoPublico />} />

          {/* Formulário do cliente (etapa do Marca com Essência©, por token) */}
          <Route path="/formulario/:token" element={<FormularioPublico />} />

          {/* Portal só-leitura da VM Rocks (parceira) — URL limpa /vm-rocks */}
          <Route path="/vm-rocks" element={<PortalVM />} />

          {/* Pré-visualização do modelo de proposta (só em desenvolvimento) */}
          {import.meta.env.DEV && <Route path="/proposta-modelo" element={<PropostaModeloDev />} />}

          {/* Fluxo autenticado (para o futuro: logins de cliente) */}
          <Route path="/login" element={<Login />} />
          {/* O PAINEL DA KA (gestão). Este é o endereço dele desde que a raiz
              virou página neutra — é o que o atalho da KA abre
              (public/site.webmanifest). Enquanto ACESSO_ABERTO for `true` o
              guarda deixa todo mundo passar: quem souber /admin entra, e é
              por isso que a raiz não traz link nenhum para cá. */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute papel="admin">
                <AdminPanel />
              </ProtectedRoute>
            }
          />
          {/* Área do cliente logado (futuro). Movida de /estudio p/ liberar a
              URL limpa /estudio (aba Estúdio do painel da KA). */}
          <Route
            path="/area-cliente"
            element={
              <ProtectedRoute papel="cliente">
                <Studio />
              </ProtectedRoute>
            }
          />

          {/* Marca por slug (deixe por último: rota dinâmica) */}
          <Route path="/:slug" element={<DemoStudio />} />
          <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
