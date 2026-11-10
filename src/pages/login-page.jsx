import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import umbclogoIMG from '../assets/umbc_logo_black.png'
import medalIMG from '../assets/umbc-bw-shield.png'
import bannerIMG from '../assets/gold-flag-header.jpg'
import '../styles/App.css'
import '../styles/Box.css'
import { supabase } from '../../supabase-functions.js/user-login/supabaseClient.js'

function LoginPage() {

  //Initalize email, password variables
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  //initliaze error state
  const [error, setError] = useState(null)

  //variable for page navigation
  const navigate = useNavigate()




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

      navigate('/dashboard')

    } catch (signInException) {
      setError(signInException instanceof Error
        ? signInException.message
        : 'Unable to sign in. Please try again.')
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

        <h1>Welcome Back</h1>
        <p>Welcome. Enter your credentials to get started.</p>


      {/*Created red error text upon, unsuccessful login*/} 
      {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}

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
    </main>
    </>
  )
}
      
export default LoginPage
