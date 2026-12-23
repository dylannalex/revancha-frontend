import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useConfig } from '../api';
import { signInLocally, signInWithGoogle } from '../auth';
import { BoardArt } from '../components/board';
import { Button, ErrorNote, Loaded, NameForm } from '../components/ui';

export const SignInPage = () => {
  const { t } = useTranslation();
  const config = useConfig();
  const google = useMutation({ mutationFn: signInWithGoogle });
  const local = useMutation({ mutationFn: signInLocally });
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-4">
      <div className="tile overflow-hidden">
        <BoardArt gameId="catan" className="h-44 w-full border-b-2 border-edge" />
        <div className="space-y-5 p-6">
          <div>
            <h1 className="text-5xl">{t('app.name')}</h1>
            <p className="mt-1 text-lg text-muted">{t('app.tagline')}</p>
          </div>
          <Loaded query={config}>
            {({ signIn }) => (
              <div className="space-y-5">
                {signIn.google && (
                  <Button
                    tone="primary"
                    className="w-full text-lg"
                    disabled={google.isPending}
                    onClick={() => google.mutate()}
                  >
                    {t('signIn.google')}
                  </Button>
                )}
                <ErrorNote error={google.error} />
                {signIn.dev && (
                  <div className="space-y-2 rounded-xl border-2 border-dashed border-muted p-4">
                    <h2 className="text-lg">{t('signIn.devTitle')}</h2>
                    <p className="text-sm text-muted">{t('signIn.devHelp')}</p>
                    <NameForm
                      label={t('common.name')}
                      submit={t('signIn.devSubmit')}
                      pending={local.isPending}
                      error={local.error}
                      onSubmit={(name) => local.mutate(name)}
                    />
                  </div>
                )}
                {!signIn.google && !signIn.dev && <p>{t('signIn.unavailable')}</p>}
              </div>
            )}
          </Loaded>
        </div>
      </div>
    </main>
  );
};
