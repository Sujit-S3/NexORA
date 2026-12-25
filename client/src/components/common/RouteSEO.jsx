import { useLocation } from 'react-router-dom';
import SEO from './SEO';
import { routeMetadata } from '../../utils/seoMetadata';

export default function RouteSEO() {
  const { pathname } = useLocation();
  return <SEO key={pathname} {...routeMetadata(pathname)} />;
}
