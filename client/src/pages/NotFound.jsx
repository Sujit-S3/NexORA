// NexORA — 404 Not Found Page

import { Link, useNavigate } from 'react-router-dom';

const NotFound = () => {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-dvh items-center justify-center overflow-x-clip bg-[#FCF3E6] px-5 pb-28 pt-28 dark:bg-[#17100D] lg:pb-16">
      <div className="rise-in w-full max-w-lg rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-8 text-center dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-12">
        <div className="font-playfair mb-4 text-[clamp(5rem,22vw,8.5rem)] font-medium leading-none text-[#500908] dark:text-[#DDBFA5]">404</div>
        <h1 className="font-playfair mb-3 text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">
          Page Not Found
        </h1>
        <p className="mx-auto mb-8 max-w-sm leading-relaxed text-[#5C5B5A] dark:text-[#D8C7B4]">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={() => navigate(-1)} className="btn-outline-dark w-full sm:w-auto">
            ← Go Back
          </button>
          <Link to="/" className="btn-primary w-full sm:w-auto">
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
