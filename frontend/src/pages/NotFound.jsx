import { Link } from 'react-router-dom';
import { Seo } from '../components/ui';

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <Seo title="Page not found" />
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-4xl">We could not find that page</h1>
      <Link to="/" className="btn-gold mt-8">Back to home</Link>
    </div>
  );
}
