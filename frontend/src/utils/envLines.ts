import type {EnvTarget} from '../services/hosting.api';

const ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/;

/* Parse KEY=value lines. Blank lines and # comments are ignored. */
export const parseEnvLines = (
  text: string,
): {variables: {key: string; value: string; target: EnvTarget}[]; error: string | null} => {
  const variables: {key: string; value: string; target: EnvTarget}[] = [];
  const seen = new Set<string>();

  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separator = line.indexOf('=');
    const key = (separator < 0 ? line : line.slice(0, separator)).trim();
    let value = separator < 0 ? '' : line.slice(separator + 1).trim();

    if (separator < 0 || !ENV_KEY.test(key)) {
      return {variables: [], error: `Line ${index + 1} is not a valid KEY=value pair.`};
    }
    if (key.startsWith('SPARESHARE_')) {
      return {variables: [], error: `${key}: names starting with SPARESHARE_ are reserved.`};
    }
    if (seen.has(key)) {
      return {variables: [], error: `${key} is listed more than once.`};
    }

    // Accept values copied from a .env file with surrounding quotes.
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }

    seen.add(key);
    variables.push({key, value, target: 'both'});
  }

  return {variables, error: null};
};
