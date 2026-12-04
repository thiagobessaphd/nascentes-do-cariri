/**
 * Nascentes do Cariri — Contratos Compartilháveis (Client-Safe) do Módulo de Importações
 *
 * Contém exclusivamente constantes, tipos de domínio e DTOs serializáveis em JSON,
 * sem dependências de Node.js, Prisma ORM ou drivers de storage, permitindo importação
 * segura tanto em Server Components/Route Handlers quanto em Client Components.
 */

import { UNIDADE_VAZAO_PADRAO, type UnidadeVazao } from '@/modules/nascentes/nascentes.dto';

export { UNIDADE_VAZAO_PADRAO, type UnidadeVazao };

/**
 * Limite máximo padrão de arquivo TXT no cliente (5 MB), espelhando o padrão do servidor.
 */
const configuredUploadSize = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_SIZE_BYTES);
export const MAX_UPLOAD_SIZE_BYTES_CLIENT = Number.isFinite(configuredUploadSize) && configuredUploadSize > 0
  ? Math.floor(configuredUploadSize)
  : 5 * 1024 * 1024;
export const MAX_UPLOAD_SIZE_MB_LABEL = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
  .format(MAX_UPLOAD_SIZE_BYTES_CLIENT / (1024 * 1024));

/**
 * Separador oficial de colunas do arquivo TXT.
 */
export const TXT_COLUMN_SEPARATOR = ';' as const;

/**
 * Colunas obrigatórias esperadas no cabeçalho na ordem oficial.
 */
export const EXPECTED_TXT_HEADER_COLUMNS = [
  'latitude',
  'longitude',
  'municipio',
  'fonte',
  'localidade',
  'data_criacao',
  'vazao_media',
] as const;

export type TxtHeaderColumn = (typeof EXPECTED_TXT_HEADER_COLUMNS)[number];

/**
 * String exata do cabeçalho canônico formatado com ponto e vírgula.
 */
export const EXPECTED_TXT_HEADER_STRING = EXPECTED_TXT_HEADER_COLUMNS.join(
  TXT_COLUMN_SEPARATOR
) as 'latitude;longitude;municipio;fonte;localidade;data_criacao;vazao_media';

/**
 * Identificadores de campo para apontamento de erros de validação.
 */
export type ImportRowField =
  | 'arquivo'
  | 'cabecalho'
  | 'linha'
  | TxtHeaderColumn;

/**
 * Códigos de erro semânticos e rastreáveis da validação de TXT.
 */
export const IMPORT_ERROR_CODES = {
  EMPTY_FILE: 'EMPTY_FILE',
  INVALID_ENCODING: 'INVALID_ENCODING',
  INVALID_HEADER: 'INVALID_HEADER',
  INVALID_COLUMN_COUNT: 'INVALID_COLUMN_COUNT',
  REQUIRED_FIELD_EMPTY: 'REQUIRED_FIELD_EMPTY',
  INVALID_DECIMAL_FORMAT: 'INVALID_DECIMAL_FORMAT',
  INVALID_COORDINATE: 'INVALID_COORDINATE',
  OUT_OF_BOUNDS_GLOBAL: 'OUT_OF_BOUNDS_GLOBAL',
  OUT_OF_BOUNDS_CARIRI: 'OUT_OF_BOUNDS_CARIRI',
  INVALID_TEXT_LENGTH: 'INVALID_TEXT_LENGTH',
  INVALID_DATE_FORMAT: 'INVALID_DATE_FORMAT',
  INVALID_CALENDAR_DATE: 'INVALID_CALENDAR_DATE',
  FUTURE_DATE: 'FUTURE_DATE',
  NEGATIVE_FLOW: 'NEGATIVE_FLOW',
  DUPLICATE_ROW_INTERNAL: 'DUPLICATE_ROW_INTERNAL',
  DUPLICATE_ROW_DATABASE: 'DUPLICATE_ROW_DATABASE',
} as const;

export type ImportErrorCode =
  (typeof IMPORT_ERROR_CODES)[keyof typeof IMPORT_ERROR_CODES];

/**
 * Estrutura de erro com localização exata (linha física, campo, código e mensagem).
 */
export interface ImportRowError {
  readonly line: number;
  readonly field: ImportRowField;
  readonly code: ImportErrorCode;
  readonly message: string;
  readonly rawValue?: string | undefined;
}

/**
 * Representação bruta de uma linha lida do arquivo físico.
 */
export interface RawTxtRow {
  readonly line: number;
  readonly columns: readonly string[];
  readonly rawContent: string;
}

/**
 * Dados válidos e normalizados de uma nascente extraída do arquivo TXT (uso no servidor/parser).
 */
export interface NascenteParsedData {
  readonly latitude: number;
  readonly longitude: number;
  readonly municipio: string;
  readonly fonte: string;
  readonly localidade: string;
  readonly dataCriacaoIso: string;
  readonly dataCriacao: Date;
  readonly vazaoMedia: number;
  readonly unidadeVazao: UnidadeVazao;
}

/**
 * Dados serializados para JSON trafegando na fronteira HTTP entre API e navegador.
 */
export interface NascenteSerializedData {
  readonly latitude: number;
  readonly longitude: number;
  readonly municipio: string;
  readonly fonte: string;
  readonly localidade: string;
  readonly dataCriacaoIso: string; // Formato canônico AAAA-MM-DD
  readonly dataCriacao: string; // ISO-8601 serializado via JSON
  readonly vazaoMedia: number; // Numérico >= 0
  readonly unidadeVazao: UnidadeVazao; // Sempre 'm³/s'
}

/**
 * Linha válida aceita pelo parser/prévia.
 */
export interface ValidTxtRow<TData = NascenteParsedData> {
  readonly line: number;
  readonly data: TData;
  readonly duplicateKey: string;
}

/**
 * Motivo pelo qual a linha foi marcada como duplicada.
 */
export const DUPLICATE_REASONS = {
  INTERNAL: 'DUPLICATE_INTERNAL',
  DATABASE: 'DUPLICATE_DATABASE',
} as const;

export type DuplicateReason =
  (typeof DUPLICATE_REASONS)[keyof typeof DUPLICATE_REASONS];

/**
 * Linha válida porém descartada da inserção por duplicidade (mesma chave normalizada).
 */
export interface DuplicateTxtRow<TData = NascenteParsedData> {
  readonly line: number;
  readonly data: TData;
  readonly duplicateKey: string;
  readonly duplicateOfLine?: number | undefined;
  readonly reason: DuplicateReason;
}

/**
 * Linha inválida contendo um ou mais erros impeditivos de negócio ou formato.
 */
export interface InvalidTxtRow {
  readonly line: number;
  readonly rawContent: string;
  readonly errors: readonly ImportRowError[];
}

/**
 * União discriminada para avaliação exaustiva de cada linha parseada.
 */
export type ParsedRowOutcome =
  | { readonly status: 'valid'; readonly row: ValidTxtRow }
  | { readonly status: 'duplicate'; readonly row: DuplicateTxtRow }
  | { readonly status: 'invalid'; readonly row: InvalidTxtRow };

/**
 * Resumo estatístico quantitativo do processamento do TXT.
 */
export interface TxtParseSummary {
  readonly totalLinhas: number;
  readonly totalValidas: number;
  readonly totalInvalidas: number;
  readonly totalDuplicadas: number;
}

/**
 * Diagnóstico consolidado retornado pelo parser para uso em API, UI de prévia e transação.
 */
export interface TxtParseResult {
  readonly headerValid: boolean;
  readonly canConfirm: boolean;
  readonly summary: TxtParseSummary;
  readonly validRows: readonly ValidTxtRow[];
  readonly duplicateRows: readonly DuplicateTxtRow[];
  readonly invalidRows: readonly InvalidTxtRow[];
  readonly allErrors: readonly ImportRowError[];
}

/**
 * Opções de entrada para execução do parser.
 */
export interface ParseNascentesTxtOptions {
  /**
   * Conjunto opcional de chaves normalizadas pré-existentes no banco de dados.
   * Quando informado, marca registros coincidentes como DUPLICATE_DATABASE.
   */
  readonly existingKeys?: ReadonlySet<string> | undefined;
}

/**
 * Valores canônicos do ciclo de vida de uma importação (alinhado ao enum StatusImportacao do banco).
 */
export const IMPORTACAO_STATUS_VALUES = [
  'VALIDANDO',
  'AGUARDANDO_CONFIRMACAO',
  'PROCESSANDO',
  'CONCLUIDA',
  'FALHOU',
  'CANCELADA',
] as const;

export type ImportacaoStatus = (typeof IMPORTACAO_STATUS_VALUES)[number];

/**
 * Alias de linha válida e duplicada na fronteira HTTP/JSON (cliente).
 */
export type ValidTxtPreviewRow = ValidTxtRow<NascenteSerializedData>;
export type DuplicateTxtPreviewRow = DuplicateTxtRow<NascenteSerializedData>;

/**
 * DTO seguro de resposta da validação de importação para consumo administrativo.
 *
 * Omitindo estritamente caminhoPrivadoArquivo e storageUrl por design de segurança.
 */
export interface ImportacaoValidationResponseDto {
  readonly importacaoId: number;
  readonly nomeArquivo: string;
  readonly hashSha256: string;
  readonly tamanhoBytes: number;
  readonly status: ImportacaoStatus;
  readonly canConfirm: boolean;
  readonly summary: TxtParseSummary;
  readonly validRows: readonly ValidTxtPreviewRow[];
  readonly duplicateRows: readonly DuplicateTxtPreviewRow[];
  readonly invalidRows: readonly InvalidTxtRow[];
  readonly allErrors: readonly ImportRowError[];
  readonly createdAt: string;
}

/**
 * Status único elegível para disparar a confirmação transacional de uma importação.
 */
export const CONFIRMABLE_IMPORTACAO_STATUS =
  'AGUARDANDO_CONFIRMACAO' satisfies ImportacaoStatus;

/**
 * Mensagem padrão registrada quando uma importação pendente é cancelada pelo administrador.
 */
export const CANCELLED_IMPORTACAO_DEFAULT_MESSAGE =
  'Importação cancelada pelo administrador antes da confirmação.' as const;

/**
 * Códigos de erro semânticos e rastreáveis da etapa de confirmação transacional.
 */
export const IMPORTACAO_COMMIT_ERROR_CODES = {
  INVALID_IMPORTACAO_INPUT: 'INVALID_IMPORTACAO_INPUT',
  IMPORTACAO_NOT_FOUND: 'IMPORTACAO_NOT_FOUND',
  IMPORTACAO_OWNERSHIP_FORBIDDEN: 'IMPORTACAO_OWNERSHIP_FORBIDDEN',
  INVALID_IMPORTACAO_STATE: 'INVALID_IMPORTACAO_STATE',
  IMPORTACAO_ALREADY_PROCESSED: 'IMPORTACAO_ALREADY_PROCESSED',
  FILE_INTEGRITY_ERROR: 'FILE_INTEGRITY_ERROR',
  INVALID_IMPORTACAO_CONTENT: 'INVALID_IMPORTACAO_CONTENT',
  TRANSACTION_FAILED: 'TRANSACTION_FAILED',
} as const;

export type ImportacaoCommitErrorCode =
  (typeof IMPORTACAO_COMMIT_ERROR_CODES)[keyof typeof IMPORTACAO_COMMIT_ERROR_CODES];

/**
 * Resumo quantitativo consolidado após a persistência transacional da importação.
 */
export interface ImportacaoCommitSummary {
  readonly totalLinhas: number;
  readonly totalInseridas: number;
  readonly totalDuplicadas: number;
  readonly totalInvalidas: number;
}

/**
 * DTO seguro de resposta da confirmação atômica de importação para consumo administrativo.
 *
 * Omite estritamente caminhoPrivadoArquivo e storageUrl por design de segurança.
 */
export interface ImportacaoConfirmResponseDto {
  readonly importacaoId: number;
  readonly nomeArquivo: string;
  readonly hashSha256: string;
  readonly status: Extract<ImportacaoStatus, 'CONCLUIDA'>;
  readonly summary: ImportacaoCommitSummary;
  readonly cacheInvalidated: boolean;
  readonly concluidaAt: string;
}

/**
 * DTO seguro de resposta do cancelamento atômico de uma importação pendente.
 *
 * Omite estritamente caminhoPrivadoArquivo e storageUrl por design de segurança.
 */
export interface ImportacaoCancelResponseDto {
  readonly importacaoId: number;
  readonly nomeArquivo: string;
  readonly hashSha256: string;
  readonly status: Extract<ImportacaoStatus, 'CANCELADA'>;
  readonly mensagemErro: string;
  readonly concluidaAt: string;
}

/**
 * Constantes canônicas de paginação para a listagem do histórico administrativo de importações.
 */
export const DEFAULT_HISTORY_PAGE = 1 as const;
export const DEFAULT_HISTORY_PAGE_SIZE = 20 as const;
export const MAX_HISTORY_PAGE_SIZE = 100 as const;

/**
 * Projeção pública/administrativa segura do autor de uma importação.
 *
 * Omite estritamente passwordHash, ativo, lastLoginAt e metadados internos.
 */
export interface ImportacaoHistoryUserDto {
  readonly id: number;
  readonly nome: string;
  readonly email: string;
}

/**
 * Item resumido e auditável de uma importação na listagem de histórico administrativo.
 *
 * Omite estritamente caminhoPrivadoArquivo e storageUrl por design de segurança.
 */
export interface ImportacaoHistoryItemDto {
  readonly id: number;
  readonly nomeArquivo: string;
  readonly hashSha256: string;
  readonly status: ImportacaoStatus;
  readonly totalLinhas: number;
  readonly totalValidas: number;
  readonly totalInvalidas: number;
  readonly totalDuplicadas: number;
  readonly mensagemErro: string | null;
  readonly createdAt: string;
  readonly concluidaAt: string | null;
  readonly usuario: ImportacaoHistoryUserDto;
}

/**
 * Metadados de paginação determinística da listagem de histórico de importações.
 */
export interface ImportacaoHistoryPaginationMeta {
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;
}

/**
 * Envelope paginado de resposta de GET /api/admin/importacoes.
 */
export interface ImportacaoHistoryListResponseDto {
  readonly data: readonly ImportacaoHistoryItemDto[];
  readonly meta: ImportacaoHistoryPaginationMeta;
}

/**
 * DTO completo de detalhe de uma importação retornado por GET /api/admin/importacoes/[id].
 *
 * Inclui contagem de nascentes efetivamente vinculadas, flag de propriedade da sessão (isOwner)
 * e, para importações pendentes (AGUARDANDO_CONFIRMACAO), o payload reconstruído de prévia
 * Omite estritamente caminhoPrivadoArquivo, storageUrl e passwordHash.
 */
export interface ImportacaoDetailResponseDto extends ImportacaoHistoryItemDto {
  readonly nascentesInseridasCount: number;
  readonly isOwner: boolean;
  readonly preview: ImportacaoValidationResponseDto | null;
}
