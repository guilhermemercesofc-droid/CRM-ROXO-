// Preview mode: usado quando Supabase não está configurado
export const isPreviewMode =
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith('http') ||
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith('your_')

export const MOCK_WORKSPACE_ID = 'preview-workspace'
export const MOCK_USER_ID = 'preview-user'

export const mockProfile = {
  id: MOCK_USER_ID,
  email: 'demo@crmroxo.com',
  workspace_id: MOCK_WORKSPACE_ID,
  role: 'admin' as const,
  full_name: 'Demo Admin',
  avatar_url: null,
}

export const mockWorkspace = {
  id: MOCK_WORKSPACE_ID,
  name: 'Workspace Demo',
  owner_id: MOCK_USER_ID,
  is_active: true,
  created_at: new Date().toISOString(),
}

export const mockStages = [
  { id: 'stage-1', workspace_id: MOCK_WORKSPACE_ID, name: 'Novo Lead', order: 1, color: '#8B5CF6', created_at: new Date().toISOString(), type: null },
  { id: 'stage-2', workspace_id: MOCK_WORKSPACE_ID, name: 'Em Contato', order: 2, color: '#3B82F6', created_at: new Date().toISOString(), type: null },
  { id: 'stage-3', workspace_id: MOCK_WORKSPACE_ID, name: 'Proposta Enviada', order: 3, color: '#F59E0B', created_at: new Date().toISOString(), type: null },
  { id: 'stage-4', workspace_id: MOCK_WORKSPACE_ID, name: 'Fechado', order: 4, color: '#10B981', created_at: new Date().toISOString(), type: 'won' },
  { id: 'stage-5', workspace_id: MOCK_WORKSPACE_ID, name: 'Venda Perdida', order: 99, color: '#EF4444', created_at: new Date().toISOString(), type: 'lost' },
]

export const mockContacts = [
  { id: 'contact-1', workspace_id: MOCK_WORKSPACE_ID, name: 'João Silva', phone: '5511999990001', instagram_username: null, channel_origin: 'whatsapp' as const, pipeline_stage_id: 'stage-1', external_id: null, created_at: new Date(Date.now() - 3600000).toISOString(), deal_value: 1500, email: null, product: 'Consultoria', source: 'store' },
  { id: 'contact-2', workspace_id: MOCK_WORKSPACE_ID, name: 'Maria Souza', phone: null, instagram_username: 'mariasouz', channel_origin: 'instagram' as const, pipeline_stage_id: 'stage-2', external_id: null, created_at: new Date(Date.now() - 7200000).toISOString(), deal_value: 3200, email: 'maria@email.com', product: 'Produto X', source: 'instagram' },
  { id: 'contact-3', workspace_id: MOCK_WORKSPACE_ID, name: 'Pedro Alves', phone: '5511999990003', instagram_username: null, channel_origin: 'whatsapp' as const, pipeline_stage_id: 'stage-4', external_id: null, created_at: new Date(Date.now() - 86400000).toISOString(), deal_value: 800, email: null, product: null, source: 'whatsapp' },
  { id: 'contact-4', workspace_id: MOCK_WORKSPACE_ID, name: 'Ana Costa', phone: null, instagram_username: 'anacosta_', channel_origin: 'instagram' as const, pipeline_stage_id: 'stage-5', external_id: null, created_at: new Date(Date.now() - 172800000).toISOString(), deal_value: 500, email: null, product: null, source: 'referral' },
]

export const mockChannels = [
  { id: 'channel-1', workspace_id: MOCK_WORKSPACE_ID, type: 'whatsapp' as const, name: 'WhatsApp Principal', credentials: { instanceName: 'demo-instance' }, status: 'active' as const, created_at: new Date().toISOString() },
  { id: 'channel-2', workspace_id: MOCK_WORKSPACE_ID, type: 'instagram' as const, name: 'Instagram Demo', credentials: { pageId: 'demo-page' }, status: 'active' as const, created_at: new Date().toISOString() },
]

export const mockConversations = [
  {
    id: 'conv-1', contact_id: 'contact-1', workspace_id: MOCK_WORKSPACE_ID, channel_id: 'channel-1',
    status: 'open' as const, assigned_to: null, created_at: new Date(Date.now() - 600000).toISOString(),
    last_message_at: new Date(Date.now() - 120000).toISOString(),
    contacts: mockContacts[0],
    channels: mockChannels[0],
    messages: [{ content: 'Oi, quero saber mais sobre o produto!', created_at: new Date(Date.now() - 120000).toISOString(), role: 'user' }],
  },
  {
    id: 'conv-2', contact_id: 'contact-2', workspace_id: MOCK_WORKSPACE_ID, channel_id: 'channel-2',
    status: 'open' as const, assigned_to: null, created_at: new Date(Date.now() - 3600000).toISOString(),
    last_message_at: new Date(Date.now() - 900000).toISOString(),
    contacts: mockContacts[1],
    channels: mockChannels[1],
    messages: [{ content: 'Vocês fazem entrega para SP?', created_at: new Date(Date.now() - 900000).toISOString(), role: 'user' }],
  },
  {
    id: 'conv-3', contact_id: 'contact-3', workspace_id: MOCK_WORKSPACE_ID, channel_id: 'channel-1',
    status: 'open' as const, assigned_to: null, created_at: new Date(Date.now() - 7200000).toISOString(),
    last_message_at: new Date(Date.now() - 1800000).toISOString(),
    contacts: mockContacts[2],
    channels: mockChannels[0],
    messages: [{ content: 'Qual o prazo de entrega?', created_at: new Date(Date.now() - 1800000).toISOString(), role: 'user' }],
  },
]

export const mockMessages = [
  { id: 'msg-1', conversation_id: 'conv-1', role: 'user' as const, content: 'Olá! Vi o anúncio de vocês.', media_url: null, media_type: null, external_id: null, created_at: new Date(Date.now() - 600000).toISOString() },
  { id: 'msg-2', conversation_id: 'conv-1', role: 'agent' as const, content: 'Olá João! Seja bem-vindo. Como posso ajudar?', media_url: null, media_type: null, external_id: null, created_at: new Date(Date.now() - 480000).toISOString() },
  { id: 'msg-3', conversation_id: 'conv-1', role: 'user' as const, content: 'Oi, quero saber mais sobre o produto!', media_url: null, media_type: null, external_id: null, created_at: new Date(Date.now() - 120000).toISOString() },
]
