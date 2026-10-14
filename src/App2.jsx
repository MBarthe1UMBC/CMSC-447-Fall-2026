import './Box.css';
import { useState } from 'react'
import './App.css'
import umbclogoIMG from './assets/umbc_logo_black.png'

function App() {
    return (
        <div style={{ alignItems: 'center', textAlign: 'center', marginTop: '50px', marginBottom: '50px', fontFamily: 'sans-serif' }}>
            <img src={umbclogoIMG} className="framework" alt="UMBC logo" width="300" height= "75" />
            <h1>Welcome Back</h1>
            <p>Welcome. Enter your credentials to get started.</p>

            <div style={{ alignItems: 'center', placeItems: 'center', textAlign: 'center'}}>

              <BoxComponent />

            </div>
          
        </div>
    );
}


function UserNameBox(){
  return (
    <div style={{ margin: "20px" }}>
      <form style={{ marginBottom: "10px" }}>
        <label>Enter username: {' '}
          <input type="text" placeholder="John Doe" style={{ padding: "6px" }} />
        </label>
      </form>
    </div>
  );
}

function PasswordBox() {
  return (
    <div style={{ margin: "20px" }}>
      <form>
        <label>Enter Password: {' '}
          <input type="password" placeholder="••••••••" style={{ padding: "6px" }} />
        </label>
      </form>
    </div>
  );

}


function MyButton() {
  const handleClick = () => {
    alert("");
  };

  return (
    <button type="button" onClick={handleClick} style={{ padding: "10px 20px", fontSize: "16px", cursor: "pointer" }}>
        Login
    </button>
  );
}

function BoxComponent() {
  return (
    <div className='parent-container'>

        <div className='box-container'>
           <UserNameBox />
        </div>

        <div className='box-container'>
           <PasswordBox/>
        </div>

        <div className='box-container'>
           <MyButton/>
        </div>
         
    </div>
  );
}

export default App