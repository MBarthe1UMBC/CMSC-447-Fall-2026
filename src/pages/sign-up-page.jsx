import { useState } from 'react';
import { Link } from 'react-router-dom';
import umbclogoIMG from '../assets/umbc_logo_black.png';
import medalIMG from '../assets/umbc-bw-shield.png';
import bannerIMG from '../assets/gold-flag-header.jpg';
import '../styles/App.css';
import '../styles/Box.css';
import { supabase } from '../../supabase-functions.js/user-login/supabaseClient.js';

function SignUpPage() {
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            name: name.trim(),
            department: department.trim(),
            requested_role: role.trim(),
          },
        },
      });

      if (signUpError) {
        throw new Error(signUpError.message);
      }

      if (data.session) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          throw new Error(`Account created, but unable to sign out: ${signOutError.message}`);
        }
      }

      setIsSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to submit your request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <img
        src={bannerIMG}
        alt=""
        style={{ display: 'block', width: '100%', height: '120px', objectFit: 'cover' }}
      />
      <main style={{ textAlign: 'center', margin: '24px 0 50px', fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px' }}>
          <img src={medalIMG} alt="UMBC shield" height="75" style={{ width: 'auto' }} />
          <img src={umbclogoIMG} alt="UMBC logo" width="300" height="75" />
        </div>
        <h2 style={{ margin: '16px 0 0' }}>Retriever Essentials Dashboard</h2>
        <h1>Request an account</h1>
        {isSubmitted ? (
          <section aria-live="polite">
            <p>Your request was submitted. Verify your email if prompted, then wait for an administrator in your department to approve your account.</p>
            <Link to="/">Return to login</Link>
          </section>
        ) : (
          <>
            <p>
              Access is available after your department administrator approves your request.
              Any correctly formatted email address is accepted; it does not need to be Gmail.
              If you cannot access the inbox, email confirmation must be disabled in Supabase Auth settings.
            </p>
            {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}
            <form className="parent-container" onSubmit={handleSubmit}>
              <label>
                Name:{' '}
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                  maxLength={120}
                  style={{ padding: '6px' }}
                />
              </label>
              <label>
                Department:{' '}
                <input
                  type="text"
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                  required
                  maxLength={120}
                  style={{ padding: '6px' }}
                />
              </label>
              <label>
                Requested role:{' '}
                <input
                  type="text"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  required
                  maxLength={120}
                  style={{ padding: '6px' }}
                />
              </label>
              <label>
                Email:{' '}
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                  style={{ padding: '6px' }}
                />
              </label>
              <label>
                Password:{' '}
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  style={{ padding: '6px' }}
                />
              </label>
              <button type="submit" disabled={isSubmitting} style={{ padding: '10px 20px', fontSize: '16px' }}>
                {isSubmitting ? 'Submitting...' : 'Submit request'}
              </button>
            </form>
            <p>Already have an account? <Link to="/">Log in</Link></p>
          </>
        )}
      </main>
    </>
  );
}

export default SignUpPage;
