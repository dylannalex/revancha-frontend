import { ArrowLeft, Check, Share2 } from 'lucide-react';
import {
  type ButtonHTMLAttributes,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ApiFailure } from '../api';
import { neutralColorFor, Pawn } from './board';

const tones = {
  primary: 'bg-wheat text-coal',
  plain: 'bg-tile text-ink',
  danger: 'bg-brick text-white',
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof tones };

export const Button = ({ tone = 'plain', className = '', type = 'button', ...rest }: ButtonProps) => (
  <button type={type} className={`piece ${tones[tone]} ${className}`} {...rest} />
);

export const ButtonLink = ({
  to,
  tone = 'plain',
  className = '',
  children,
}: {
  to: string;
  tone?: keyof typeof tones;
  className?: string;
  children: ReactNode;
}) => (
  <Link to={to} className={`piece ${tones[tone]} ${className}`}>
    {children}
  </Link>
);

export const TextButton = ({ className = '', type = 'button', ...rest }: ButtonProps) => (
  <button
    type={type}
    className={`min-h-11 rounded-lg px-2 font-bold underline decoration-2 underline-offset-4 disabled:opacity-60 ${className}`}
    {...rest}
  />
);

export const useErrorText = () => {
  const { t, i18n } = useTranslation();
  return (error: Error) => {
    const key = `errors.${error instanceof ApiFailure ? error.code : 'GENERIC'}`;
    return i18n.exists(key) ? t(key as 'errors.GENERIC') : t('errors.GENERIC');
  };
};

export const ErrorNote = ({ error }: { error: Error | null }) => {
  const errorText = useErrorText();
  if (!error) return null;
  return (
    <p role="alert" className="font-bold text-danger">
      {errorText(error)}
    </p>
  );
};

export const PageHeader = ({
  title,
  back,
  action,
}: {
  title: string;
  back?: string;
  action?: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <header className="flex min-h-12 items-center gap-3">
      {back && (
        <Link
          to={back}
          aria-label={t('common.back')}
          className="tile grid size-11 shrink-0 place-items-center"
        >
          <ArrowLeft className="size-5" />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 text-3xl wrap-anywhere">{title}</h1>
      {action}
    </header>
  );
};

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3">
    <h2 className="text-xl">{title}</h2>
    {children}
  </section>
);

export const Empty = ({ title, help }: { title: string; help: string }) => (
  <div className="tile flex items-center gap-4 p-5">
    <Pawn fill="#8593a5" className="size-12 shrink-0" />
    <div>
      <p className="font-display text-lg font-medium">{title}</p>
      <p className="text-muted">{help}</p>
    </div>
  </div>
);

type Loadable<T> = { data: T | undefined; error: Error | null; refetch: () => unknown };

export function Loaded<T>({ query, children }: { query: Loadable<T>; children: (data: T) => ReactNode }) {
  const { t } = useTranslation();
  if (query.data !== undefined) return children(query.data);
  if (query.error instanceof ApiFailure && query.error.status === 404) return <NotFound />;
  if (query.error) {
    return (
      <div className="tile space-y-3 p-5">
        <ErrorNote error={query.error} />
        <Button onClick={() => query.refetch()}>{t('common.retry')}</Button>
      </div>
    );
  }
  return (
    <div role="status" className="flex justify-center gap-2 py-16">
      <span className="sr-only">{t('common.loading')}</span>
      {['#c9533b', '#f0bd4a', '#4aa3b5'].map((fill, index) => (
        <span key={fill} className="animate-bounce" style={{ animationDelay: `${index * 120}ms` }}>
          <Pawn fill={fill} />
        </span>
      ))}
    </div>
  );
}

export const NotFound = () => {
  const { t } = useTranslation();
  return (
    <div className="tile space-y-4 p-5">
      <h1 className="text-2xl">{t('common.notFound')}</h1>
      <p className="text-muted">{t('common.notFoundHelp')}</p>
      <ButtonLink to="/" tone="primary">
        {t('common.goHome')}
      </ButtonLink>
    </div>
  );
};

export const Avatar = ({
  id,
  image,
  fill,
}: {
  id: string;
  image?: string | null;
  fill?: string | undefined;
}) =>
  image ? (
    <img
      src={image}
      alt=""
      referrerPolicy="no-referrer"
      className="size-10 shrink-0 rounded-full border-2 border-edge object-cover"
    />
  ) : (
    <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-edge bg-inset">
      <Pawn fill={fill ?? neutralColorFor(id)} className="size-7" />
    </span>
  );

export const PersonRow = ({
  id,
  name,
  image,
  fill,
  detail,
  to,
  children,
}: {
  id: string;
  name: string;
  image?: string | null;
  fill?: string;
  detail?: ReactNode;
  to?: string | null;
  children?: ReactNode;
}) => (
  <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
    <Avatar id={id} image={image} fill={fill} />
    <div className="min-w-0 flex-1 basis-32">
      {to ? (
        <Link to={to} className="font-bold underline-offset-4 wrap-anywhere hover:underline">
          {name}
        </Link>
      ) : (
        <span className="font-bold wrap-anywhere">{name}</span>
      )}
      {detail && <div className="text-sm text-muted">{detail}</div>}
    </div>
    {children}
  </li>
);

export const List = ({ children }: { children: ReactNode }) => (
  <ul className="tile divide-y-2 divide-edge/15 overflow-hidden">{children}</ul>
);

export const ConfirmButton = ({
  label,
  message,
  onConfirm,
  pending,
  error = null,
}: {
  label: string;
  message: string;
  onConfirm: () => void;
  pending: boolean;
  error?: Error | null;
}) => {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <div>
      <TextButton className="text-danger" onClick={() => dialog.current?.showModal()}>
        {label}
      </TextButton>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="tile m-auto w-[min(26rem,calc(100vw-2rem))] p-5 text-ink"
      >
        <div className="space-y-4">
          <h2 id={titleId} className="text-xl">
            {label}
          </h2>
          <p>{message}</p>
          <ErrorNote error={error} />
          <div className="flex flex-wrap justify-end gap-3">
            <Button onClick={() => dialog.current?.close()}>{t('common.cancel')}</Button>
            <Button tone="danger" disabled={pending} onClick={onConfirm}>
              {label}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
};

export const ShareLink = ({ path, title }: { path: string; title: string }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${path}`;
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const share = async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  };
  return (
    <div className="space-y-2">
      <input
        readOnly
        value={url}
        aria-label={title}
        className="field text-sm"
        onFocus={(event) => event.target.select()}
      />
      <Button tone="primary" onClick={share} className="w-full sm:w-auto">
        {copied ? <Check className="size-5" /> : <Share2 className="size-5" />}
        <span aria-live="polite">{copied ? t('common.copied') : t('common.share')}</span>
      </Button>
    </div>
  );
};

export const NameForm = ({
  label,
  submit,
  initial = '',
  placeholder,
  pending,
  error,
  onSubmit,
}: {
  label: string;
  submit: string;
  initial?: string;
  placeholder?: string;
  pending: boolean;
  error: Error | null;
  onSubmit: (name: string) => void;
}) => {
  const [name, setName] = useState(initial);
  const id = useId();
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!name.trim()) return;
    onSubmit(name.trim());
    if (!initial) setName('');
  };
  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          className="field min-w-0 flex-1"
          value={name}
          maxLength={40}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" tone="primary" disabled={pending || !name.trim()}>
          {submit}
        </Button>
      </div>
      <ErrorNote error={error} />
    </form>
  );
};
