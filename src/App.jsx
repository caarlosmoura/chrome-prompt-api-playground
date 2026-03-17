import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  Paper,
  Slider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';
import PsychologyAltRounded from '@mui/icons-material/PsychologyAltRounded';
import TuneRounded from '@mui/icons-material/TuneRounded';

const availabilityOptions = { languages: ['pt'] };
const sampleQuestion =
  'Explique de forma simples quem inventou o JavaScript e por que essa linguagem foi criada.';

const initialPrompt = `
Voce e um assistente de IA que responde em portugues do Brasil.
Seja claro, objetivo e entregue a resposta em texto simples.
`;

function normalizeTopK(value, maxTopK) {
  return Math.min(maxTopK, Math.max(1, Number.parseInt(value, 10) || 1));
}

function formatAvailabilityLabel(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getAvailabilityTone(value) {
  if (value === 'available' || value === 'ready' || value === 'complete') {
    return 'success';
  }

  if (value === 'unavailable' || value === 'error' || value === 'stopped') {
    return 'error';
  }

  return 'warning';
}

function getAvailabilityMessage(value) {
  const messages = {
    available: 'Modelo local pronto para uso.',
    downloadable: 'O modelo ainda precisa ser preparado. O envio da pergunta deve iniciar esse fluxo.',
    downloading: 'O navegador esta baixando o modelo local. Isso pode levar alguns minutos.',
    unavailable: 'Este dispositivo nao atende aos requisitos do modelo local.',
    checking: 'Validando suporte do navegador e do modelo...',
    generating: 'Sessao criada. Recebendo resposta em streaming.',
    complete: 'Resposta concluida.',
    ready: 'Modelo pronto. Envie uma pergunta para iniciar.',
    stopped: 'Geracao interrompida pelo usuario.',
    error: 'O ambiente atual nao esta pronto para usar a Prompt API.',
    attention: 'O navegador retornou um estado que exige acao do usuario.',
  };

  return messages[value] || 'Status desconhecido.';
}

export default function App() {
  const sessionRef = useRef(null);
  const abortControllerRef = useRef(null);

  const [status, setStatus] = useState({
    kind: 'checking',
    message: getAvailabilityMessage('checking'),
  });
  const [params, setParams] = useState(null);
  const [temperature, setTemperature] = useState(1);
  const [topK, setTopK] = useState(1);
  const [question, setQuestion] = useState('');
  const [output, setOutput] = useState('A resposta vai aparecer aqui.');
  const [isGenerating, setIsGenerating] = useState(false);
  const [fatalError, setFatalError] = useState('');
  const panelSx = {
    border: '1px solid rgba(86, 58, 37, 0.1)',
    borderRadius: 3,
    background:
      'linear-gradient(180deg, rgba(255, 252, 247, 0.98), rgba(255, 246, 236, 0.94))',
    boxShadow: '0 22px 44px rgba(67, 42, 22, 0.06)',
  };

  const innerCardSx = {
    p: 1.5,
    borderRadius: 2.5,
    border: '1px solid rgba(86, 58, 37, 0.08)',
    background:
      'linear-gradient(180deg, rgba(255,255,255,0.96), rgba(255,251,246,0.96))',
    boxShadow: '0 10px 20px rgba(67, 42, 22, 0.03)',
  };

  useEffect(() => {
    let active = true;

    async function boot() {
      try {
        const isChrome = !!window.chrome;
        if (!isChrome) {
          throw new Error('Use Google Chrome ou Chrome Canary para testar a Prompt API.');
        }

        if (!('LanguageModel' in self)) {
          throw new Error('A API LanguageModel nao esta ativa. Habilite a Prompt API nas flags do Chrome.');
        }

        const modelParams = await LanguageModel.params();
        if (!active) {
          return;
        }

        setParams(modelParams);
        setTemperature(modelParams.defaultTemperature);
        setTopK(normalizeTopK(modelParams.defaultTopK, modelParams.maxTopK));

        const availability = await LanguageModel.availability(availabilityOptions);
        if (!active) {
          return;
        }

        setStatus({
          kind: availability === 'available' ? 'ready' : availability,
          message:
            availability === 'available'
              ? getAvailabilityMessage('ready')
              : getAvailabilityMessage(availability),
        });
      } catch (error) {
        if (!active) {
          return;
        }

        setFatalError(error.message);
        setStatus({
          kind: 'error',
          message: error.message,
        });
        setOutput(`Erro: ${error.message}`);
      }
    }

    boot();

    return () => {
      active = false;
      abortControllerRef.current?.abort();
      sessionRef.current?.destroy?.();
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      return;
    }

    if (isGenerating) {
      abortControllerRef.current?.abort();
      setStatus({
        kind: 'stopped',
        message: getAvailabilityMessage('stopped'),
      });
      setIsGenerating(false);
      return;
    }

    try {
      setIsGenerating(true);
      setOutput('Preparando sessao...');

      const availability = await LanguageModel.availability(availabilityOptions);
      setStatus({
        kind: availability,
        message: getAvailabilityMessage(availability),
      });

      if (availability === 'unavailable') {
        throw new Error('O modelo local nao esta disponivel neste dispositivo.');
      }

      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();

      sessionRef.current?.destroy?.();

      const safeTopK = normalizeTopK(topK, params.maxTopK);
      setTopK(safeTopK);

      sessionRef.current = await LanguageModel.create({
        expectedInputLanguages: ['pt'],
        temperature,
        topK: safeTopK,
        initialPrompts: [
          {
            role: 'system',
            content: initialPrompt,
          },
        ],
        monitor(monitor) {
          monitor.addEventListener('downloadprogress', (progress) => {
            const percent = progress.total
              ? Math.round((progress.loaded / progress.total) * 100)
              : Math.round(progress.loaded * 100);

            setStatus({
              kind: 'downloading',
              message: `Baixando modelo local: ${percent}%`,
            });
            setOutput('Preparando modelo local no navegador...');
          });
        },
      });

      const stream = await sessionRef.current.promptStreaming(
        [
          {
            role: 'user',
            content: trimmedQuestion,
          },
        ],
        {
          signal: abortControllerRef.current.signal,
        }
      );

      setStatus({
        kind: 'generating',
        message: getAvailabilityMessage('generating'),
      });
      setOutput('');

      let fullText = '';
      for await (const chunk of stream) {
        if (abortControllerRef.current.signal.aborted) {
          break;
        }

        fullText += chunk;
        setOutput(fullText);
      }

      if (!abortControllerRef.current.signal.aborted) {
        setStatus({
          kind: 'complete',
          message: getAvailabilityMessage('complete'),
        });
      }
    } catch (error) {
      setOutput(`Erro: ${error.message}`);
      setStatus({
        kind: 'attention',
        message: error.message,
      });
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at top left, rgba(177, 79, 40, 0.12), transparent 22%), radial-gradient(circle at top right, rgba(31, 95, 116, 0.08), transparent 18%), linear-gradient(180deg, #f6efe4 0%, #ecdfcf 100%)',
        py: { xs: 2, md: 3 },
      }}
    >
      <Container maxWidth={false} sx={{ px: { xs: 1.25, md: 3 } }}>
        <Stack spacing={2.25}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, md: 2.75 },
              ...panelSx,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(90deg, rgba(177,79,40,0.06), transparent 28%, transparent 72%, rgba(31,95,116,0.05))',
                pointerEvents: 'none',
              }}
            />
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              alignItems={{ xs: 'flex-start', md: 'center' }}
              justifyContent="space-between"
              sx={{ position: 'relative' }}
            >
              <Stack spacing={0.9}>
                <Chip
                  icon={<PsychologyAltRounded />}
                  label="AI on Chrome"
                  color="primary"
                  variant="outlined"
                  size="small"
                  sx={{
                    alignSelf: 'flex-start',
                    backgroundColor: 'rgba(255,255,255,0.8)',
                    borderColor: 'rgba(177, 79, 40, 0.22)',
                  }}
                />
                <Typography
                  variant="h1"
                  sx={{
                    fontSize: { xs: '1.42rem', md: '2.35rem' },
                    whiteSpace: { xs: 'normal', lg: 'nowrap' },
                    color: '#2f241b',
                  }}
                >
                  Chrome Prompt API Playground
                </Typography>
                <Typography sx={{ color: 'rgba(63, 48, 36, 0.76)', maxWidth: 780 }}>
                  Teste a Prompt API do Chrome com parametros de geracao, streaming de resposta e status do modelo local.
                </Typography>
              </Stack>

              <Alert
                severity={getAvailabilityTone(status.kind)}
                variant="standard"
                sx={{
                  width: { xs: '100%', md: 'min(420px, 100%)' },
                  borderRadius: 2.5,
                  alignItems: 'center',
                  border: '1px solid rgba(86, 58, 37, 0.09)',
                  backgroundColor: 'rgba(255, 255, 255, 0.72)',
                  color: 'text.primary',
                  '& .MuiAlert-message': {
                    width: '100%',
                  },
                  '& .MuiAlert-icon': {
                    color: 'inherit',
                    opacity: 0.82,
                  },
                }}
              >
                <strong>{formatAvailabilityLabel(status.kind)}</strong>
                {' - '}
                {status.message}
              </Alert>
            </Stack>
          </Paper>

          <Grid container spacing={2.25} alignItems="stretch">
            <Grid size={{ xs: 12, lg: 4 }} sx={{ display: 'flex' }}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 1.75, md: 2.25 },
                  height: '100%',
                  width: '100%',
                  ...panelSx,
                }}
              >
                <Stack component="form" spacing={2.25} onSubmit={handleSubmit} sx={{ height: '100%' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                    <Box>
                      <Typography variant="overline" color="primary" sx={{ opacity: 0.9 }}>
                        Composer
                      </Typography>
                      <Typography variant="h5" sx={{ color: '#2f241b', mb: 0.25 }}>
                        Controle da geracao
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      color="secondary"
                      onClick={() => setQuestion(sampleQuestion)}
                      sx={{
                        whiteSpace: 'nowrap',
                        borderColor: 'rgba(31, 95, 116, 0.22)',
                        backgroundColor: 'rgba(255,255,255,0.72)',
                      }}
                    >
                      Pergunta exemplo
                    </Button>
                  </Stack>

                  <Paper variant="outlined" sx={innerCardSx}>
                    <Stack spacing={1.5}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography fontWeight={700} fontSize="0.95rem">
                          Temperature
                        </Typography>
                        <Chip
                          size="small"
                          label={temperature.toFixed(1)}
                          sx={{ backgroundColor: 'rgba(177, 79, 40, 0.08)' }}
                        />
                      </Stack>
                      <Slider
                        value={temperature}
                        min={0}
                        max={params?.maxTemperature ?? 2}
                        step={0.1}
                        onChange={(_, value) => setTemperature(value)}
                        valueLabelDisplay="auto"
                      />
                      <Typography variant="body2" color="text.secondary">
                        Valores menores deixam a resposta mais previsivel. Valores maiores aumentam a variacao.
                      </Typography>
                    </Stack>
                  </Paper>

                  <Paper variant="outlined" sx={innerCardSx}>
                    <Stack spacing={1.5}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography fontWeight={700} fontSize="0.95rem">
                          Top K
                        </Typography>
                        <Chip
                          size="small"
                          label={String(topK)}
                          sx={{ backgroundColor: 'rgba(31, 95, 116, 0.08)' }}
                        />
                      </Stack>
                      <TextField
                        type="number"
                        value={topK}
                        onChange={(event) => setTopK(event.target.value)}
                        inputProps={{
                          min: 1,
                          max: params?.maxTopK ?? 1,
                        }}
                      />
                      <Typography variant="body2" color="text.secondary">
                        Limita quantas opcoes provaveis entram na selecao antes da amostragem final.
                      </Typography>
                    </Stack>
                  </Paper>

                  <TextField
                    label="Pergunta"
                    multiline
                    minRows={7}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="Digite sua pergunta. O submit deste formulario conta como gesto do usuario."
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 3,
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.96), rgba(255,250,244,0.92))',
                      },
                      '& .MuiInputLabel-root': {
                        fontSize: '0.93rem',
                      },
                    }}
                  />

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 'auto' }}>
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      startIcon={isGenerating ? <TuneRounded /> : <AutoAwesomeRounded />}
                      disabled={!params || !!fatalError}
                      sx={{
                        flex: 1,
                        py: 1.15,
                        background:
                          'linear-gradient(135deg, #ae4f29 0%, #c26238 100%)',
                      }}
                    >
                      {isGenerating ? 'Interromper resposta' : 'Enviar pergunta'}
                    </Button>
                    <Button
                      type="button"
                      variant="text"
                      color="secondary"
                      onClick={() => setOutput('A resposta vai aparecer aqui.')}
                    >
                      Limpar output
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, lg: 8 }} sx={{ display: 'flex' }}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 1.75, md: 2.25 },
                  minHeight: { xs: 380, md: 520 },
                  width: '100%',
                  ...panelSx,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(180deg, rgba(31,95,116,0.035), transparent 18%, transparent)',
                    pointerEvents: 'none',
                  }}
                />
                <Stack spacing={1.5} sx={{ height: '100%' }}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    sx={{ position: 'relative' }}
                  >
                    <Box>
                      <Typography variant="overline" color="primary" sx={{ opacity: 0.9 }}>
                        Output
                      </Typography>
                      <Typography variant="h5" sx={{ color: '#2f241b', mb: 0.25 }}>
                        Resposta em streaming
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      color={getAvailabilityTone(status.kind)}
                      label={formatAvailabilityLabel(status.kind)}
                      variant="outlined"
                      sx={{ backgroundColor: 'rgba(255,255,255,0.62)' }}
                    />
                  </Stack>
                  <Divider />
                  <Typography
                    component="pre"
                    sx={{
                      flex: 1,
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                      fontFamily: '"Segoe UI", sans-serif',
                      fontSize: { xs: '0.93rem', md: '0.98rem' },
                      lineHeight: 1.75,
                      color: 'text.primary',
                      padding: { xs: 1.25, md: 1.5 },
                      borderRadius: 2.5,
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(255,250,244,0.95))',
                      border: '1px solid rgba(86, 58, 37, 0.08)',
                      minHeight: { xs: 260, md: 100 },
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
                    }}
                  >
                    {output}
                  </Typography>
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      </Container>
    </Box>
  );
}
