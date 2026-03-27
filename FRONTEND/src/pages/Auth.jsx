import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../services/api';
import './Auth.css';

const Auth = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [signInData, setSignInData] = useState({ email: '', password: '' });
  const [signUpData, setSignUpData] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const navigate = useNavigate();

  const handleSignInChange = (e) => {
    setSignInData({ ...signInData, [e.target.name]: e.target.value });
  };

  const handleSignUpChange = (e) => {
    setSignUpData({ ...signUpData, [e.target.name]: e.target.value });
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/auth/login', signInData);
      localStorage.setItem('token', response.data.token);
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (signUpData.password !== signUpData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      await api.post('/auth/register', {
        name: signUpData.name,
        email: signUpData.email,
        password: signUpData.password
      });
      toast.success('Registration successful! Please sign in.');
      setIsSignUp(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className={`auth-container ${isSignUp ? 's-signup' : ''}`}>
      <div className="cont">
        <div className="form sign-in">
          <h2>Sign In</h2>
          <form onSubmit={handleSignIn}>
            <label>
              <span>Email Address</span>
              <input type="email" name="email" value={signInData.email} onChange={handleSignInChange} required />
            </label>
            <label>
              <span>Password</span>
              <input type="password" name="password" value={signInData.password} onChange={handleSignInChange} required />
            </label>
            <button className="submit" type="submit">Sign In</button>
          </form>
          
          <div className="social-media">
            <ul>
              <li><img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" alt="facebook" /></li>
              <li><img src="https://cdn-icons-png.flaticon.com/512/733/733579.png" alt="twitter" /></li>
              <li><img src="https://cdn-icons-png.flaticon.com/512/3536/3536505.png" alt="linkedin" /></li>
              <li><img src="https://cdn-icons-png.flaticon.com/512/2111/2111463.png" alt="instagram" /></li>
            </ul>
          </div>
        </div>

        <div className="sub-cont">
          <div className="img">
            <div className="img-text m-up">
              <h1>New here?</h1>
              <p>Sign up and discover new opportunities</p>
            </div>
            <div className="img-text m-in">
              <h1>One of us?</h1>
              <p>Just sign in, we missed you!</p>
            </div>
            <div className="img-btn" onClick={() => setIsSignUp(!isSignUp)}>
              <span className="m-up">Sign Up</span>
              <span className="m-in">Sign In</span>
            </div>
          </div>
          <div className="form sign-up">
            <h2>Sign Up</h2>
            <form onSubmit={handleSignUp}>
              <label>
                <span>Name</span>
                <input type="text" name="name" value={signUpData.name} onChange={handleSignUpChange} required />
              </label>
              <label>
                <span>Email</span>
                <input type="email" name="email" value={signUpData.email} onChange={handleSignUpChange} required />
              </label>
              <label>
                <span>Password</span>
                <input type="password" name="password" value={signUpData.password} onChange={handleSignUpChange} required />
              </label>
              <label>
                <span>Confirm Password</span>
                <input type="password" name="confirmPassword" value={signUpData.confirmPassword} onChange={handleSignUpChange} required />
              </label>
              <button type="submit" className="submit">Sign Up Now</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
