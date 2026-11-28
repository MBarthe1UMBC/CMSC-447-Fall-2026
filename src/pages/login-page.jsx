import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import umbclogoIMG from '../assets/umbc_logo_black.png'
import medalIMG from '../assets/umbc-bw-shield.png'
import bannerIMG from '../assets/gold-flag-header.jpg'
import '../styles/App.css'
import '../styles/Box.css'
import { supabase } from '../../supabase-functions.js/user-login/supabaseClient.js'
import { getCurrentUserAccess } from '../../supabase-functions.js/user-login/userHelper'

function LoginPage() {

  //Initalize email, password variables
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  //initliaze error state
  const [error, setError] = useState(null)

  //variable for page navigation
  const navigate = useNavigate()
  const location = useLocation()

  //sends a login query to supabase, valid login can go to the main dashboard page
  const handleSubmit = async (event) => {

    event.preventDefault()
    setError(null)

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })

      //show error for invalid login
      if (signInError) {
        setError(signInError.message)
        return
      }

      const { profile } = await getCurrentUserAccess()
      if (!profile) {
        const { error: signOutError } = await supabase.auth.signOut()
        if (signOutError) {
          throw new Error(`Your account is not approved yet, and sign-out failed: ${signOutError.message}`)
        }
        setError('Your account is awaiting department approval.')
        return
      }

      navigate('/dashboard')

    } catch (signInException) {
      let errorMessage = signInException instanceof Error
        ? signInException.message
        : 'Unable to sign in. Please try again.'
      try {
        const { error: signOutError } = await supabase.auth.signOut()
        if (signOutError) {
          errorMessage = `${errorMessage} Sign-out also failed: ${signOutError.message}`
        }
      } catch (signOutException) {
        errorMessage = `${errorMessage} Unable to clear the signed-in session${
          signOutException instanceof Error ? `: ${signOutException.message}` : '.'
        }`
      }
      setError(errorMessage)
    }
  }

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

        <h1>Welcome Back!</h1>
        <p>Enter your credentials to get started.</p>


      {/*Created red error text upon, unsuccessful login*/} 
      {(error || location.state?.message) && (
        <p role={error ? 'alert' : 'status'} style={{ color: error ? 'red' : '#334155' }}>
          {error || location.state.message}
        </p>
      )}

      <form className="parent-container" onSubmit={handleSubmit}>

        {/*box that holds user email and email updates*/}
        <div className="box-container">
          <label>
            Enter Email:{' '}
            <input
              type="email"
              value={email}
              placeholder="JohnDoe@email.com"
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              style={{ padding: '6px' }}
            />
          </label>
        </div>

         {/*Box that holds user password and passwordupdates*/}
        <div className="box-container">
          <label>
            Enter Password:{' '}
            <input
              type="password"
              value={password}
              placeholder="••••••••"
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              style={{ padding: '6px' }}
            />
          </label>
        </div>

        <div className="box-container">
          <button
            type="submit"
            style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer' }}
          >
            Login
          </button>
        </div>
      </form>
      <p>Need an account? <Link to="/signup">Request access</Link></p>
    </main>
    </>
  )
}
      
export default LoginPage
