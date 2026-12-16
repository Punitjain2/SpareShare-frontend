import {apiRequest} from './apiClient';

type InstallResponse = {
  success?: boolean;
  message?: string;
  installationUrl?: string;
  data?: {
    installationUrl?: string;
    url?: string;
  };
};


export type GitHubRepository = {
  id: string;
  fullName: string;
  defaultBranch?: string;
  private: boolean;
  cloneUrl?: string;
  /* GitHub account or organisation the repository came through. */
  accountLogin?: string;
};

export type GitHubAccount = {
  installationId: number;
  accountLogin: string;
  accountType?: string;
  repositoryCount?: number;
};

export type GitHubConnection = {
  connected: boolean;
  accounts: GitHubAccount[];
  repositories: GitHubRepository[];
};

/* Returns the GitHub page to open. With `selectAccount`, GitHub asks
   which account to use even when the browser is already signed in. */
export async function startGitHubInstallation(
  options: {selectAccount?: boolean} = {},
): Promise<string> {
  const response = (await apiRequest('/github/install', {
    method: 'POST',
    auth: true,
    body: {selectAccount: options.selectAccount === true},
  })) as InstallResponse;

  if (response?.success === false) {
    throw new Error(response.message || 'Unable to start GitHub installation.');
  }

  const installationUrl =
    response?.installationUrl ||
    response?.data?.installationUrl ||
    response?.data?.url;

  if (!installationUrl || !/^https:\/\//i.test(installationUrl)) {
    throw new Error(
      'GitHub installation API did not return a valid installation URL.',
    );
  }

  return installationUrl;
}

/* Everything the GitHub tab shows: the connected accounts and their
   repositories. "Not connected" is a normal answer here, not an error. */
export async function getGitHubConnection(): Promise<GitHubConnection> {
  try {
    const response: any = await apiRequest('/github/repositories', {
      method: 'GET',
      auth: true,
    });
    const accounts: GitHubAccount[] = Array.isArray(response?.accounts)
      ? response.accounts
      : response?.installation
        ? [response.installation]
        : [];
    return {
      connected: true,
      accounts,
      repositories: mapRepositories(response),
    };
  } catch (err: any) {
    if (err?.code === 'GITHUB_NOT_CONNECTED') {
      return {connected: false, accounts: [], repositories: []};
    }
    throw err;
  }
}

export async function disconnectGitHubAccount(installationId: number) {
  return apiRequest(
    `/github/disconnect?installationId=${encodeURIComponent(String(installationId))}`,
    {method: 'DELETE', auth: true},
  );
}

const mapRepositories = (response: any): GitHubRepository[] => {
  const candidates = [
    response,
    response?.repositories,
    response?.repos,
    response?.data,
    response?.data?.repositories,
    response?.data?.repos,
    response?.data?.items,
  ];

  const records = candidates.find(Array.isArray);

  if (!records) {
    throw new Error(
      'Unexpected repository API response. Expected a repository array.',
    );
  }

  return records.map((repo: any) => {
    const owner =
      typeof repo.owner === 'string'
        ? repo.owner
        : repo.owner?.login || '';

    const fullName =
      repo.full_name ||
      repo.fullName ||
      [owner, repo.name].filter(Boolean).join('/');

    return {
      id: String(repo.id ?? repo.node_id ?? fullName),
      fullName: String(fullName || 'Unnamed repository'),
      defaultBranch: repo.default_branch || repo.defaultBranch || '',
      private: Boolean(repo.private),
      cloneUrl: repo.clone_url || repo.cloneUrl || undefined,
      accountLogin: repo.accountLogin || owner || undefined,
    };
  });
};

export async function getGitHubRepositories(): Promise<GitHubRepository[]> {
  const response: any = await apiRequest('/github/repositories', {
    method: 'GET',
    auth: true,
  });

  if (response?.success === false) {
    throw new Error(response.message || 'Unable to fetch GitHub repositories.');
  }

  return mapRepositories(response);
}
