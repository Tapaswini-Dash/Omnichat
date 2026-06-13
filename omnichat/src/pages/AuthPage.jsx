import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";
import omniChatIcon from "../assets/omnichat-icon.svg";
import authbg from "../assets/authbg.jpg";

const CATEGORIES = ["Technology","Retail","Healthcare","Education","Finance","Food & Beverage","Media","General"];

const SLIDES = [
  {
    tag: "Welcome",
    icon: null,
    customImage: (
      <img
        src={omniChatIcon}
        alt="Branding"
        className="w-full max-w-[380px] h-auto rounded-2xl drop-shadow-2xl opacity-90"
      />
    ),
    title: null,
    sub: "The all-in-one workspace for smarter communication.",
  },
  {
    tag: "Real-time",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" width={48} height={48} className="max-h-12">
        <path d="M4 16a12 12 0 1 1 24 0A12 12 0 0 1 4 16z" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" fill="rgba(255,255,255,0.1)"/>
        <path d="M16 10v6l4 2" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
      </svg>
    ),
    iconBg: "linear-gradient(135deg,#a78bfa,#7c3aed)",
    title: <span className="text-white text-4xl font-extrabold tracking-tighter text-center">Always <em className="text-[#a78bfa] not-italic">On</em></span>,
    sub: "Real-time messaging that keeps your team in sync — anytime, anywhere.",
  },
  {
    tag: "Secure",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" width={48} height={48} className="max-h-12">
        <path d="M16 4l10 4v8c0 5.5-4 10-10 12C10 26 6 21.5 6 16V8l10-4z" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" fill="rgba(255,255,255,0.1)"/>
        <path d="M11 16l3.5 3.5L21 12" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    iconBg: "linear-gradient(135deg,#34d399,#059669)",
    title: <span className="text-white text-4xl font-extrabold tracking-tighter text-center">Built for <em className="text-[#34d399] not-italic">Trust</em></span>,
    sub: "End-to-end encrypted conversations. Your data stays yours, always.",
  },
];

const AuthPage = () => {
  const navigate = useNavigate();
  const { login, signup, isAuthenticated, user, updateUser } = useAuth();
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState("Technology");
  const [showPass, setShowPass] = useState(false);
  const [slide, setSlide] = useState(0);

  const showGoogleLogin = mode === "login" || (mode === "signup" && role === "user");

  useEffect(() => {
    if (isAuthenticated && user) redirect(user.role);
  }, [isAuthenticated, user]);

  useEffect(() => {
    const t = setInterval(() => setSlide(s => (s + 1) % SLIDES.length), 4000);
    return () => clearInterval(t);
  }, []);

  const redirect = (r) => {
    if (r === "admin") navigate("/admin");
    else if (r === "business") navigate("/business");
    else navigate("/chat");
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError(""); 
    setLoading(true);
    try {
      const response = await axios.post("http://localhost:8000/auth/google", 
        { credential: credentialResponse.credential }, 
        { withCredentials: true }
      );
  const u = response.data.user || response.data;
updateUser(u);
redirect(u.role);
    } catch (err) {
      setError("Google authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); 
    setError(""); 
    setLoading(true);
    const result = mode === "login"
      ? await login(email, password)
      : await signup({ name, email, password, role, business_name: businessName, category });
    setLoading(false);
    if (result.success) redirect(result.user.role);
    else setError(result.error || "Something went wrong");
  };

  const switchMode = (m) => {
    setMode(m); 
    setError(""); 
    setName(""); 
    setEmail(""); 
    setPassword(""); 
    setRole("user");
  };

  return (
    <div 
      className="flex h-screen overflow-hidden font-sans bg-cover bg-center bg-no-repeat bg-fixed" 
      style={{backgroundImage: `url(${authbg})`}}
    >
      {/* LEFT SIDE - GRID CAROUSEL */}
      <div className="flex-[1.2] hidden md:flex flex-col items-center justify-center relative overflow-hidden bg-black/50 backdrop-blur-sm">
        <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 opacity-[0.03] pointer-events-none">
          {[...Array(16)].map((_, i) => <div key={i} className="border-[0.5px] border-white/50" />)}
        </div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-[120px]" />
        
        <div className="w-full max-w-lg z-10 flex flex-col items-center">
          <div className="overflow-hidden w-full">
            <div className="flex transition-all duration-700 ease-in-out" style={{ transform: `translateX(-${slide * 100}%)` }}>
              {SLIDES.map((sl, i) => (
                <div key={i} className="min-w-full flex flex-col items-center justify-center px-8">
                  <div className="mb-8">
                    <span className="bg-white/5 border border-white/10 text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] px-4 py-1.5 rounded-full">
                      {sl.tag}
                    </span>
                  </div>
                  <div className="h-32 flex items-center justify-center mb-10">
                    {sl.customImage || (
                      <div className="w-24 h-24 rounded-3xl flex items-center justify-center shadow-2xl" style={{ background: sl.iconBg }}>
                        {sl.icon}
                      </div>
                    )}
                  </div>
                  <div className="text-center min-h-[120px]">
                    {sl.title && <div className="mb-4 h-12 flex items-center justify-center">{sl.title}</div>}
                    <p className="text-white/40 text-sm max-w-[300px] mx-auto leading-relaxed">{sl.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 justify-center mt-12">
            {SLIDES.map((_, i) => (
              <button 
                key={i} 
                onClick={() => setSlide(i)} 
                className={`h-1 rounded-full transition-all duration-500 ${slide === i ? 'w-10 bg-orange-400' : 'w-2 bg-white/10'}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT SIDE - FORM PANEL */}
      <div className="flex-1 max-w-[500px] bg-[#0c0b12]/95 backdrop-blur-sm border-l border-white/10 flex flex-col relative overflow-y-auto">
        <div className="flex flex-col min-h-full px-10 py-12">
          
          <div className="flex flex-col items-center justify-center gap-3 mb-10">
            <img src={omniChatIcon} className="w-10 h-10" alt="Logo" />
            <span className="text-2xl font-extrabold text-white tracking-tighter">
              Omni<span className="text-[#fb923c]">Chat</span>
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            <div className="bg-[#141320]/80 p-1 rounded-xl border border-white/10 flex mb-8">
              {["login", "signup"].map(m => (
                <button 
                  key={m} 
                  onClick={() => switchMode(m)} 
                  className={`flex-1 py-2.5 rounded-lg text-xs font-bold transition-all ${mode === m ? 'bg-gradient-to-br from-[#fb923c] to-[#ea6a10] text-white' : 'text-white/30'}`}
                >
                  {m === "login" ? "Sign In" : "Register"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {showGoogleLogin && (
                <div className="space-y-4 mb-4">
                  <GoogleLogin onSuccess={handleGoogleSuccess} theme="filled_black" shape="pill" width={400} />
                  <div className="flex items-center gap-4 text-white/10">
                    <div className="flex-1 h-px bg-current" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/20">OR</span>
                    <div className="flex-1 h-px bg-current" />
                  </div>
                </div>
              )}

              {mode === "signup" && (
                <div className="grid grid-cols-2 gap-4">
                  <input 
                    className="w-full bg-[#141320]/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500/50 transition-all" 
                    placeholder="Name" 
                    value={name} 
                    onChange={e=>setName(e.target.value)} 
                    required 
                  />
                  <select 
                    className="bg-[#141320]/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 outline-none focus:border-orange-500/50 transition-all" 
                    value={role} 
                    onChange={e=>setRole(e.target.value)}
                  >
                    <option value="user">User</option>
                    <option value="business">Business</option>
                  </select>
                </div>
              )}

              <input 
                className="w-full bg-[#141320]/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500/50 transition-all" 
                type="email" 
                placeholder="Email" 
                value={email} 
                onChange={e=>setEmail(e.target.value)} 
                required 
              />
              
              <div className="relative">
                <input 
                  type={showPass ? "text" : "password"} 
                  className="w-full bg-[#141320]/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500/50 transition-all" 
                  placeholder="Password" 
                  value={password} 
                  onChange={e=>setPassword(e.target.value)} 
                  required 
                />
                <button 
                  type="button" 
                  onClick={() => setShowPass(!showPass)} 
                  className="absolute right-4 top-3 text-white/20 hover:text-white/40 bg-transparent border-none cursor-pointer"
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>

              {mode === "signup" && role === "business" && (
                <div className="grid grid-cols-2 gap-4">
                  <input 
                    className="w-full bg-[#141320]/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-orange-500/50 transition-all" 
                    placeholder="Business Name" 
                    value={businessName} 
                    onChange={e=>setBusinessName(e.target.value)} 
                  />
                  <select 
                    className="bg-[#141320]/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white/80 outline-none focus:border-orange-500/50 transition-all" 
                    value={category} 
                    onChange={e=>setCategory(e.target.value)}
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}

              {error && (
                <div className="text-[#f87171] text-[11px] bg-red-400/5 border border-red-400/10 p-3 rounded-xl text-center">
                  {error}
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading} 
                className="w-full py-4 bg-gradient-to-r from-[#fb923c] to-[#ea6a10] text-white font-bold text-sm rounded-xl shadow-xl shadow-orange-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Processing..." : mode === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>
          </div>

          <div className="mt-8 text-center">
            <p className="text-xs text-white/30">
              {mode === "login" ? "Don't have an account?" : "Already a member?"}
              <button 
                onClick={() => switchMode(mode === "login" ? "signup" : "login")} 
                className="text-[#fb923c] font-bold ml-2 hover:underline bg-transparent border-none p-0 cursor-pointer"
              >
                {mode === "login" ? "Get Started" : "Sign In"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;