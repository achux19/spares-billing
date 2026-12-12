import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, FormControlLabel, IconButton, Paper, Switch, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material'
import RestoreIcon from '@mui/icons-material/Restore'
import { api, errorMessage } from '../../api/client'
import { GROUPS } from '../../site/contentSchema'
import GalleryManager from './GalleryManager'

/** The owner edits the words on the customer website. A field left empty shows the built-in text. No deployment needed. */
export function WebsiteContentEditor({ base = '/website-content', gallery = true }: { base?: string; gallery?: boolean }) {
  const qc = useQueryClient()
  const [tab, setTab] = useState(0)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const saved = useQuery({ queryKey: ['website-content', base], queryFn: async () => (await api.get<Record<string, string>>(base)).data })
  const server = saved.data ?? {}
  const value = (k: string) => draft[k] ?? server[k] ?? ''
  const dirty = Object.keys(draft).filter((k) => draft[k] !== (server[k] ?? ''))

  const save = useMutation({
    mutationFn: async () => {
      const body: Record<string, string> = {}
      dirty.forEach((k) => { body[k] = draft[k] })
      return (await api.put<Record<string, string>>(base, body)).data
    },
    onSuccess: (data) => {
      qc.setQueryData(['website-content', base], data)
      setDraft({})
      setMsg({ type: 'success', text: 'Saved. Your website shows the new wording within a few minutes.' })
    },
    onError: (e) => setMsg({ type: 'error', text: errorMessage(e) }),
  })

  const group = GROUPS[tab]
  const set = (k: string, v: string) => { setMsg(null); setDraft({ ...draft, [k]: v }) }

  return (
    <Box>
      <Paper variant="outlined" sx={{ p: { xs: 1.5, md: 3 } }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2 }}>
          {GROUPS.map((g) => <Tab key={g.id} label={g.title} />)}
        </Tabs>
        {group.note && <Alert severity="info" sx={{ mb: 2 }}>{group.note}</Alert>}

        {group.id === 'hose' && (
          <Box sx={{ mb: 2 }}>
            <FormControlLabel
              control={<Switch checked={value('hose.enabled') === 'true'} onChange={(e) => set('hose.enabled', e.target.checked ? 'true' : '')} />}
              label="Show the Hose crimping page on my website" />
          </Box>
        )}

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          {group.fields.map((f) => (
            <Box key={f.key} sx={{ display: 'flex', gap: 0.5, alignItems: 'flex-start', gridColumn: f.multiline ? { md: '1 / -1' } : undefined }}>
              <TextField fullWidth size="small" label={f.label} value={value(f.key)} multiline={f.multiline} minRows={f.multiline ? 2 : undefined}
                placeholder={f.def.replace(/\n/g, ' / ')} onChange={(e) => set(f.key, e.target.value)}
                helperText={f.hint} slotProps={{ htmlInput: { maxLength: 4000 }, formHelperText: { sx: { whiteSpace: 'pre-line' } } }} />
              <Tooltip title="Use the standard text">
                <span><IconButton size="small" disabled={value(f.key) === ''} onClick={() => set(f.key, '')}><RestoreIcon fontSize="small" /></IconButton></span>
              </Tooltip>
            </Box>
          ))}
        </Box>

        {gallery && group.id === 'hose' && <Box sx={{ mt: 3 }}><GalleryManager group="hose" /></Box>}

        {msg && <Alert severity={msg.type} sx={{ mt: 2 }}>{msg.text}</Alert>}
        <Box sx={{ mt: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
          <Button variant="contained" disabled={dirty.length === 0 || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Saving…' : `Save${dirty.length ? ` (${dirty.length} changed)` : ''}`}
          </Button>
          {dirty.length > 0 && <Button color="inherit" onClick={() => setDraft({})}>Discard changes</Button>}
        </Box>
      </Paper>
    </Box>
  )
}

export default function WebsiteContentPage() {
  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Website content</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Change any heading, sentence or list on your customer website. Leave a box empty to use the standard text. Changes need no deployment.
      </Typography>
      <WebsiteContentEditor />
    </Box>
  )
}
