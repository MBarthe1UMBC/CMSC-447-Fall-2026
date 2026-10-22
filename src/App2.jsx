import './Box.css';
import { useState } from 'react'
import './App.css'
import umbclogoIMG from './assets/umbc_logo_black.png'

import { supabase } from '/supabase-functions.js/user-login/supabaseClient.js'

function App() {

    //Initalize email, password variables
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    //initliaze error state
    const [error, setError] = useState(null);


    return (
        <div style={{ alignItems: 'center', textAlign: 'center', marginTop: '50px', marginBottom: '50px', fontFamily: 'sans-serif' }}>

            {/*Display UMBC Logo on top*/} 
            <img src={umbclogoIMG} className="framework" alt="UMBC logo" width="300" height= "75" />

            <h1>Welcome Back</h1>
            <p>Welcome. Enter your credentials to get started.</p>

            <div style={{ alignItems: 'center', placeItems: 'center', textAlign: 'center'}}>

              {/*Created red error text upon, unsuccessful login*/} 
              {error && <p style={{ color: 'red' }}>{error}</p>}

               {/*Box that holds login space & button */} 
              <BoxComponent
                          email={email} 
                          setEmail={setEmail}
                          password={password} 
                          setPassword={setPassword}
                          error={error} 
                          setError={setError} />

            </div>
          
        </div>
    );
}

//Box that holds user email and updates variable
function EmailBox({email, setEmail}){
  return (
    <div style={{ margin: "20px" }}>
      <form style={{ marginBottom: "10px" }}>
        <label>Enter Email: {' '}
          <input 
                type="email"
                value={email} 
                placeholder="JohnDoe@email.com"
                onChange={(e) => setEmail(e.target.value)} 
                style={{ padding: "6px" }} />
        </label>
      </form>
    </div>
  );
}

//Box that holds user password and updates variable
function PasswordBox({password, setPassword}) {
  return (
    <div style={{ margin: "20px" }}>
      <form>
        <label>Enter Password: {' '}
          <input 
                type="password"
                value={password} 
                placeholder="••••••••"
                onChange={(e) => setPassword(e.target.value)} 
                style={{ padding: "6px" }} />
        </label>
      </form>
    </div>
  );

}

//for screen's button to send login request
function MyButton({email, password, error, setError}) {

  return (
    <button 
          type="button" 
          onClick={() => SignInUser({ email, password, setError })}
          style={{ padding: "10px 20px", fontSize: "16px", cursor: "pointer" }}>
        Login
    </button>
  );
}

//sends a login query to supabase
async function SignInUser({email, password,setError}) {

   const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    // Updates error state to show on screen
    if (error){

      console.log("Login failed!", error.message);

      setError(error.message);
    }

    else{
      console.log("success", data.user);
      setError(null);
      alert("Successfully logged in!");
    }

  };

//main box component holding login space & button 
function BoxComponent({email, setEmail, password, setPassword, error, setError}) {
  return (
    <div className='parent-container'>

        <div className='box-container'>
           <EmailBox 
                    email={email} 
                    setEmail={setEmail}/>
        </div>

        <div className='box-container'>
           <PasswordBox 
                    password={password} 
                    setPassword={setPassword}/>
        </div>

        <div className='box-container'>
           <MyButton
                    email={email} 
                    password={password} 
                    error = {error}
                    setError = {setError}/>
        </div>
         
    </div>
  );
}

export default App