import { boxPhoto } from '../boxPresentation';

export default function BoxPhoto({ plan, className = '' }) {
  const { theme, url } = boxPhoto(plan);
  return <div className={`${className} store-photo-${theme}`}
    style={url ? { backgroundImage: `url("${url}")` } : undefined} aria-hidden="true" />;
}
