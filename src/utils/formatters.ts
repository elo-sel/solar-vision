/**
 * Reduz um ID do Firestore (string longa e aleatória) para uma referência
 * curta de exibição (ex: "s1hd"). Uso apenas visual — nunca usar o valor
 * retornado para busca, comparação, roteamento ou chamadas de API.
 */
export const shortId = (id: string, length = 4): string => id.slice(0, length);

/**
 * Identificador curto de exibição de uma anomalia. Prioriza o `code`
 * sequencial gerado pelo back-end (ex: "PT-01"); cai para `shortId(id)`
 * apenas em dados legados que ainda não têm `code`.
 */
export const anomalyDisplayCode = (anomaly: { id: string; code?: string }): string =>
  anomaly.code || shortId(anomaly.id);
