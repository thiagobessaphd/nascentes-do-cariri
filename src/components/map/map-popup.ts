/**
 * Nascentes do Cariri — Módulo de Tooltip e Popup
 * Implementa formatadores puros, fábrica DOM imune a XSS e vinculação de acessibilidade
 * para os marcadores de nascentes no mapa Leaflet.
 */

import type L from 'leaflet';
import type { NascentePublicDto } from '@/modules/nascentes/nascentes.dto';
import { UNIDADE_VAZAO_PADRAO } from '@/modules/nascentes/nascentes.dto';

export const NASCENTE_POPUP_ANCHOR: [number, number] = [0, -36];
export const NASCENTE_TOOLTIP_ANCHOR: [number, number] = [14, -18];

const LITROS_POR_METRO_CUBICO = 1000;
const UNIDADE_VAZAO_LITROS_SEGUNDO = 'L/s';
const VAZAO_DECIMAIS_MIN = 2;
const VAZAO_DECIMAIS_MAX_PADRAO = 3;
const VAZAO_DECIMAIS_MAX_PEQUENOS = 6;
const LIMIAR_VAZAO_MUITO_PEQUENA = 0.001;

interface VazaoFormatadaPartes {
  readonly primary: string;
  readonly secondary: string | null;
}

/**
 * Formata um número não-negativo no padrão pt-BR exibindo de 2 a 3 casas decimais
 * (alinhado ao DECIMAL(10, 3) do banco), expandindo automaticamente para até 6 casas
 * quando 0 < valor < 0,001 para evitar arredondamento enganoso para "0,00".
 */
function formatNumeroVazaoPtBr(valor: number): string {
  const normalized = valor === 0 ? 0 : valor;
  const maxFractionDigits =
    normalized > 0 && normalized < LIMIAR_VAZAO_MUITO_PEQUENA
      ? VAZAO_DECIMAIS_MAX_PEQUENOS
      : VAZAO_DECIMAIS_MAX_PADRAO;

  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: VAZAO_DECIMAIS_MIN,
    maximumFractionDigits: maxFractionDigits,
  }).format(normalized);
}

/**
 * Resolve e formata a vazão principal (na unidade informada) e o equivalente
 * em L/s a partir do valor numérico original, antes de qualquer arredondamento.
 */
function buildVazaoPartes(
  vazaoMedia?: number | string | null,
  unidade: string = UNIDADE_VAZAO_PADRAO
): VazaoFormatadaPartes {
  if (vazaoMedia === null || vazaoMedia === undefined) {
    return { primary: 'Não informada', secondary: null };
  }

  if (typeof vazaoMedia === 'string' && vazaoMedia.trim() === '') {
    return { primary: 'Não informada', secondary: null };
  }

  const num = typeof vazaoMedia === 'number' ? vazaoMedia : Number(vazaoMedia);
  if (!Number.isFinite(num) || num < 0) {
    return { primary: 'Não informada', secondary: null };
  }

  const normalizedNum = num === 0 ? 0 : num;
  const unit = unidade?.trim() || UNIDADE_VAZAO_PADRAO;
  const primary = `${formatNumeroVazaoPtBr(normalizedNum)} ${unit}`;

  if (unit !== UNIDADE_VAZAO_PADRAO) {
    return { primary, secondary: null };
  }

  const vazaoLitrosPorSegundo = normalizedNum * LITROS_POR_METRO_CUBICO;
  const secondary = `(${formatNumeroVazaoPtBr(vazaoLitrosPorSegundo)} ${UNIDADE_VAZAO_LITROS_SEGUNDO})`;
  return { primary, secondary };
}

/**
 * Popula um elemento DOM com a vazão formatada usando exclusivamente `textContent`,
 * separando a conversão em L/s em um `span` próprio para permitir quebra responsiva.
 */
function populateVazaoElement(
  container: HTMLElement,
  vazaoMedia?: number | string | null,
  unidade: string = UNIDADE_VAZAO_PADRAO,
  prefix: string = ''
): void {
  const { primary, secondary } = buildVazaoPartes(vazaoMedia, unidade);
  if (!secondary) {
    container.textContent = `${prefix}${primary}`;
    return;
  }

  const primarySpan = document.createElement('span');
  primarySpan.className = 'nascente-flow-primary';
  primarySpan.textContent = `${prefix}${primary}`;

  const secondarySpan = document.createElement('span');
  secondarySpan.className = 'nascente-flow-secondary';
  secondarySpan.textContent = ` ${secondary}`;

  container.appendChild(primarySpan);
  container.appendChild(secondarySpan);
}

/**
 * Formata o valor da vazão média no padrão brasileiro (2 a 3 casas decimais,
 * com expansão até 6 casas quando 0 < valor < 0,001) e anexa o equivalente
 * em L/s calculado sobre o valor original quando a unidade for 'm³/s'.
 * Retorna 'Não informada' se o valor for nulo, indefinido, vazio, inválido ou negativo.
 *
 * @param vazaoMedia - Valor numérico ou string numérica da vazão
 * @param unidade - Unidade de medida
 */
export function formatVazao(
  vazaoMedia?: number | string | null,
  unidade: string = UNIDADE_VAZAO_PADRAO
): string {
  const { primary, secondary } = buildVazaoPartes(vazaoMedia, unidade);
  return secondary ? `${primary} ${secondary}` : primary;
}

/**
 * Formata a data civil de criação (AAAA-MM-DD) para exibição em pt-BR (DD/MM/AAAA)
 *
 * @param isoDate - Data civil no formato AAAA-MM-DD
 */
export function formatDataCriacao(isoDate?: string | null): string {
  if (!isoDate || typeof isoDate !== 'string') {
    return 'Não informada';
  }

  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return 'Não informada';
  }

  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/**
 * Formata as coordenadas geográficas cartográficas (latitude e longitude)
 * com 6 casas decimais de precisão submétrica.
 *
 * @param latitude - Latitude em graus decimais (-90 a 90)
 * @param longitude - Longitude em graus decimais (-180 a 180)
 */
export function formatCoordenadas(
  latitude?: number | null,
  longitude?: number | null
): string {
  if (
    latitude === null ||
    latitude === undefined ||
    longitude === null ||
    longitude === undefined
  ) {
    return 'Não informadas';
  }

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return 'Não informadas';
  }

  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}


export const DEFAULT_POPUP_OPTIONS: L.PopupOptions = {
  // O Leaflet já soma popupAnchor do ícone à posição do popup.
  offset: [0, 0],
  closeButton: true,
  autoPan: true,
  autoPanPadding: [20, 20],
  className: 'nascente-leaflet-popup',
  maxWidth: 320,
  minWidth: 285,
};

export const DEFAULT_TOOLTIP_OPTIONS: L.TooltipOptions = {
  // tooltipAnchor também é aplicado pelo Leaflet ao posicionar a tooltip.
  offset: [0, 0],
  direction: 'right',
  sticky: false,
  opacity: 0.96,
  className: 'nascente-leaflet-tooltip',
};

export function createNascenteTooltipElement(nascente: NascentePublicDto): HTMLElement {
  if (typeof document === 'undefined') {
    throw new Error('createNascenteTooltipElement requer um ambiente com DOM (document indisponível).');
  }

  const container = document.createElement('div');
  container.className = 'nascente-tooltip';
  container.setAttribute('role', 'tooltip');

  const header = document.createElement('div');
  header.className = 'nascente-tooltip-header';

  const title = document.createElement('strong');
  title.className = 'nascente-tooltip-title';
  title.textContent = nascente.fonte?.trim() || 'Nascente sem denominação';
  header.appendChild(title);

  const body = document.createElement('div');
  body.className = 'nascente-tooltip-body';

  const location = document.createElement('span');
  location.className = 'nascente-tooltip-location';
  const localidade = nascente.localidade?.trim() || '';
  const municipio = nascente.municipio?.trim() || '';
  if (localidade && municipio) {
    location.textContent = `${localidade}, ${municipio}`;
  } else if (localidade) {
    location.textContent = localidade;
  } else if (municipio) {
    location.textContent = municipio;
  } else {
    location.textContent = 'Cariri';
  }
  body.appendChild(location);

  const flow = document.createElement('span');
  flow.className = 'nascente-tooltip-flow';
  populateVazaoElement(flow, nascente.vazao_media, nascente.unidade_vazao, 'Vazão: ');
  body.appendChild(flow);

  container.appendChild(header);
  container.appendChild(body);

  return container;
}

/**
 * Cria uma linha de par chave-valor para o elemento `<dl>` do popup.
 */
function createDetailRow(
  term: string,
  value: string | ((dd: HTMLElement) => void),
  variant: 'default' | 'flow' | 'coords' = 'default'
): HTMLDivElement {
  const row = document.createElement('div');
  row.className = variant !== 'default'
    ? `nascente-popup-row nascente-popup-row--${variant}`
    : 'nascente-popup-row';

  const dt = document.createElement('dt');
  dt.className = 'nascente-popup-term';
  dt.textContent = term;

  const dd = document.createElement('dd');
  dd.className = variant === 'coords'
    ? 'nascente-popup-value nascente-popup-value--coords'
    : 'nascente-popup-value';

  if (typeof value === 'function') {
    value(dd);
  } else {
    dd.textContent = value;
  }

  row.appendChild(dt);
  row.appendChild(dd);
  return row;
}

export function createNascentePopupElement(nascente: NascentePublicDto): HTMLElement {
  if (typeof document === 'undefined') {
    throw new Error('createNascentePopupElement requer um ambiente com DOM (document indisponível).');
  }

  const article = document.createElement('article');
  article.className = 'nascente-popup';
  const titleId = `nascente-popup-title-${nascente.id}`;
  article.setAttribute('aria-labelledby', titleId);

  const header = document.createElement('header');
  header.className = 'nascente-popup-header';

  const badge = document.createElement('span');
  badge.className = 'nascente-popup-badge';
  badge.textContent = 'Nascente';
  header.appendChild(badge);

  const title = document.createElement('h3');
  title.id = titleId;
  title.className = 'nascente-popup-title';
  title.textContent = nascente.fonte?.trim() || 'Nascente sem denominação';
  header.appendChild(title);

  article.appendChild(header);

  const dl = document.createElement('dl');
  dl.className = 'nascente-popup-details';

  dl.appendChild(
    createDetailRow(
      'Vazão média',
      (dd) => populateVazaoElement(dd, nascente.vazao_media, nascente.unidade_vazao),
      'flow'
    )
  );
  dl.appendChild(createDetailRow('Município', nascente.municipio?.trim() || 'Não informado'));
  dl.appendChild(createDetailRow('Localidade', nascente.localidade?.trim() || 'Não informada'));
  dl.appendChild(createDetailRow('Data de criação', formatDataCriacao(nascente.data_criacao)));
  dl.appendChild(createDetailRow('Coordenadas', formatCoordenadas(nascente.latitude, nascente.longitude), 'coords'));

  article.appendChild(dl);

  return article;
}

/**
 * Converte o atributo HTML `title` nativo do elemento DOM do marcador em `aria-label`,
 * evitando que o navegador exiba uma segunda caixa nativa sobre o Tooltip customizado no hover,
 * enquanto preserva a leitura acessível para leitores de tela.
 */
function suppressNativeBrowserTitleOnMarker(marker: L.Marker): void {
  if (typeof marker.getElement !== 'function') {
    return;
  }

  const markerElement = marker.getElement();
  if (!markerElement) {
    return;
  }

  const nativeTitle = markerElement.getAttribute('title');
  if (nativeTitle) {
    if (!markerElement.getAttribute('aria-label')) {
      markerElement.setAttribute('aria-label', nativeTitle);
    }
    markerElement.removeAttribute('title');
  }
}

/**
 * Vincula tooltip, popup e eventos acessíveis de teclado e foco a um marcador Leaflet.
 * - Atribui tooltip no hover/focus (ocultando-o automaticamente quando o popup estiver aberto)
 * - Remove o atributo `title` nativo do DOM ao montar para evitar tooltip duplicado do navegador
 * - Atribui popup no clique ou toque
 * - Habilita abertura de popup pelas teclas Enter e Espaço quando o marcador estiver em foco
 * - Configura `aria-label` e `title` descritivos no botão nativo de fechar do popup
 *
 * @param marker - Marcador Leaflet alvo
 * @param nascente - Dados públicos da nascente
 * @param popupOptions - Opções customizadas de popup (opcional)
 * @param tooltipOptions - Opções customizadas de tooltip (opcional)
 */
export function bindNascenteInteractions(
  marker: L.Marker,
  nascente: NascentePublicDto,
  popupOptions?: L.PopupOptions,
  tooltipOptions?: L.TooltipOptions
): void {
  if (typeof document === 'undefined') {
    return;
  }

  if (typeof marker.bindTooltip === 'function') {
    const tooltipElement = createNascenteTooltipElement(nascente);
    marker.bindTooltip(tooltipElement, {
      ...DEFAULT_TOOLTIP_OPTIONS,
      ...tooltipOptions,
    });
  }

  if (typeof marker.bindPopup === 'function') {
    const popupElement = createNascentePopupElement(nascente);
    marker.bindPopup(popupElement, {
      ...DEFAULT_POPUP_OPTIONS,
      ...popupOptions,
    });
  }

  if (typeof marker.on === 'function') {
    marker.on('add', () => {
      suppressNativeBrowserTitleOnMarker(marker);
    });

    marker.on('mouseover', () => {
      suppressNativeBrowserTitleOnMarker(marker);
    });

    marker.on('tooltipopen', () => {
      suppressNativeBrowserTitleOnMarker(marker);
      if (
        typeof marker.isPopupOpen === 'function' &&
        marker.isPopupOpen() &&
        typeof marker.closeTooltip === 'function'
      ) {
        marker.closeTooltip();
      }
    });

    marker.on('keydown', (event: L.LeafletKeyboardEvent) => {
      const key = event.originalEvent?.key;
      if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
        event.originalEvent?.preventDefault();
        if (typeof marker.openPopup === 'function') {
          marker.openPopup();
        }
      }
    });

    marker.on('popupopen', (event: L.PopupEvent) => {
      if (typeof marker.closeTooltip === 'function') {
        marker.closeTooltip();
      }

      const container = event.popup?.getElement();
      if (container) {
        const closeButton = container.querySelector<HTMLAnchorElement>('.leaflet-popup-close-button');
        if (closeButton) {
          const fonteNome = nascente.fonte?.trim();
          const ariaLabel = fonteNome
            ? `Fechar detalhes da nascente ${fonteNome}`
            : 'Fechar detalhes da nascente';

          closeButton.setAttribute('aria-label', ariaLabel);
          closeButton.setAttribute('title', ariaLabel);
        }
      }
    });
  }
}
