import React from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';

export const SignupPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  React.useEffect(() => {
    navigate('/get-started?step=1&industry=CAFE', { replace: true });
  }, [navigate]);

  return null;
};
