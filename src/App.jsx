import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://rplujkbumjsaytqqdbwz.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_IZRwCcAGNoIBMTgJgY4qQg__FF1oy8V';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const categories = [
  { id: 'all', label: 'All opportunities' },
  { id: 'job', label: 'Jobs' },
  { id: 'business', label: 'Businesses' },
  { id: 'service', label: 'Services' },
];

const samples = [
  { id: 'sample-1', listing_type: 'job', title: 'Sales and marketing assistant', category: 'Sales', location: 'Kampala', description: 'A growing local business is looking for an energetic person to help connect customers with useful products.', status: 'approved', sample: true },
  { id: 'sample-2', listing_type: 'business', title: 'Fresh produce delivery', category: 'Small business', location: 'Wakiso', description: 'Fresh fruits and vegetables delivered to homes and small restaurants. Contact the owner for today’s selection.', contact_phone: '+256 700 000000', status: 'approved', sample: true },
  { id: 'sample-3', listing_type: 'service', title: 'Graphic design and poster creation', category: 'Creative services', location: 'Kampala', description: 'Affordable posters, social media graphics and business branding for small businesses.', contact_phone: '+256 700 000000', status: 'approved', sample: true },
];

function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('All Uganda');
  const [showAuth, setShowAuth] = useState(false);
  const [showPost, setShowPost] = useState(false);
  const [authMode, setAuthMode] = useState('signup');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [authForm, setAuthForm] = useState({ name: '', phone: '', email: '', password: '' });
  const [postForm, setPostForm] = useState({ listing_type: 'job', title: '', category: '', location: 'Kampala', description: '', contact_phone: '', whatsapp_number: '' });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    loadListings();
  }, [session]);

  useEffect(() => {
    if (session?.user) loadProfile(session.user);
    else setProfile(null);
  }, [session]);

  async function loadProfile(user) {
    let { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (!data) {
      const fallback = { id: user.id, full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Member', phone: user.user_metadata?.phone || '', account_types: ['job_seeker'] };
      const created = await supabase.from('profiles').upsert(fallback).select('*').maybeSingle();
      data = created.data || fallback;
    }
    setProfile(data || null);
  }

  async function loadListings() {
    const { data, error } = await supabase.from('listings').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) {
      setListings(samples);
      return;
    }
    setListings(data?.length ? data : samples);
  }

  const visibleListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter(item => {
      const typeMatch = tab === 'all' || item.listing_type === tab;
      const locationMatch = location === 'All Uganda' || (item.location || '').toLowerCase().includes(location.toLowerCase());
      const textMatch = !q || [item.title, item.description, item.category, item.location].some(v => (v || '').toLowerCase().includes(q));
      return typeMatch && locationMatch && textMatch;
    });
  }, [listings, tab, search, location]);

  async function submitAuth(e) {
    e.preventDefault();
    setBusy(true); setNotice('');
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: authForm.email, password: authForm.password,
          options: { data: { full_name: authForm.name, phone: authForm.phone } }
        });
        if (error) throw error;
        if (data.user) {
          const { error: profileError } = await supabase.from('profiles').upsert({
            id: data.user.id, full_name: authForm.name, phone: authForm.phone,
            account_types: ['job_seeker']
          });
          if (profileError) throw profileError;
        }
        setNotice('Account created. Check your email if confirmation is requested, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authForm.email, password: authForm.password });
        if (error) throw error;
        setShowAuth(false);
      }
    } catch (err) { setNotice(err.message || 'Something went wrong. Please try again.'); }
    finally { setBusy(false); }
  }

  async function submitListing(e) {
    e.preventDefault();
    if (!session?.user) { setShowPost(false); setShowAuth(true); setNotice('Please sign in before posting an opportunity.'); return; }
    setBusy(true); setNotice('');
    const { error } = await supabase.from('listings').insert({
      owner_id: session.user.id, listing_type: postForm.listing_type,
      title: postForm.title, description: postForm.description,
      category: postForm.category, location: postForm.location,
      contact_phone: postForm.contact_phone, whatsapp_number: postForm.whatsapp_number,
      status: 'pending'
    });
    setBusy(false);
    if (error) { setNotice(error.message); return; }
    setShowPost(false); setPostForm({ listing_type: 'job', title: '', category: '', location: 'Kampala', description: '', contact_phone: '', whatsapp_number: '' });
    setNotice('Your listing has been submitted for review. It will appear publicly after approval.');
    loadListings();
  }

  async function signOut() { await supabase.auth.signOut(); setNotice('You have signed out.'); }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" aria-label="Opportunity Hub Uganda home"><span className="brand-mark">OH</span><span>Opportunity <b>Hub Uganda</b></span></a>
      <nav className="nav-links"><a href="#opportunities">Explore</a><a href="#how">How it works</a></nav>
      <div className="top-actions">
        {session ? <><span className="welcome">Hi, {profile?.full_name || session.user.email?.split('@')[0]}</span><button className="button button-light" onClick={signOut}>Sign out</button></> : <button className="button button-light" onClick={() => { setAuthMode('signin'); setShowAuth(true); }}>Sign in</button>}
        <button className="button button-primary" onClick={() => session ? setShowPost(true) : (setAuthMode('signup'), setShowAuth(true))}>+ Post an opportunity</button>
      </div>
    </header>

    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse"></span> BUILT FOR EVERYDAY OPPORTUNITY</div>
          <h1>Your next opportunity<br/><em>starts here.</em></h1>
          <p>Discover jobs, promote your business and find trusted services — all in one place, starting in Kampala and Wakiso.</p>
          <div className="hero-actions"><a className="button button-primary button-large" href="#opportunities">Explore opportunities <span>↗</span></a><button className="button button-outline button-large" onClick={() => session ? setShowPost(true) : (setAuthMode('signup'), setShowAuth(true))}>Share an opportunity</button></div>
          <div className="hero-proof"><span className="proof-icon">✓</span> A local hub for jobs, business and services</div>
        </div>
        <div className="hero-art" aria-label="Opportunity categories illustration">
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="art-card art-main"><span className="art-label">YOUR NEXT MOVE</span><div className="art-emoji">✦</div><strong>Find your<br/>possibility.</strong><small>One connection can change everything.</small></div>
          <div className="float-card float-job"><span>↗</span><div><b>New jobs</b><small>Find your fit</small></div></div>
          <div className="float-card float-business"><span>◎</span><div><b>Grow a business</b><small>Reach more people</small></div></div>
          <div className="art-spark spark-one">✳</div><div className="art-spark spark-two">✦</div>
        </div>
      </section>

      <section className="search-panel" id="opportunities">
        <div className="search-heading"><div><span className="section-kicker">MAKE YOUR MOVE</span><h2>Find an opportunity</h2></div><span className="live-note"><span className="live-dot"></span> Opportunities across Uganda</span></div>
        <div className="search-controls"><label className="search-input"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search jobs, businesses, skills..." /></label><label className="location-select"><span>⌖</span><select value={location} onChange={e => setLocation(e.target.value)}><option>All Uganda</option><option>Kampala</option><option>Wakiso</option><option>Entebbe</option><option>Mukono</option><option>Jinja</option><option>Mbarara</option><option>Gulu</option></select></label><button className="button button-primary search-button">Search</button></div>
        <div className="category-tabs">{categories.map(c => <button key={c.id} className={tab === c.id ? 'tab active' : 'tab'} onClick={() => setTab(c.id)}>{c.label}{c.id === 'all' && <span>{listings.length}</span>}</button>)}</div>
        <div className="listing-grid">
          {visibleListings.map(item => <article className="listing-card" key={item.id}><div className="listing-top"><span className={'type-pill ' + item.listing_type}>{item.listing_type}</span><span className="listing-location">⌖ {item.location || 'Uganda'}</span></div><h3>{item.title}</h3><p>{item.description || 'Contact the poster to learn more about this opportunity.'}</p><div className="listing-meta"><span>{item.category || 'General'}</span><span>{item.sample ? 'Featured example' : new Date(item.created_at).toLocaleDateString()}</span></div><div className="listing-footer">{item.sample ? <span className="contact-link">Example listing</span> : <a className="contact-link" href={item.whatsapp_number || item.contact_phone ? 'https://wa.me/' + (item.whatsapp_number || item.contact_phone).replace(/[^0-9]/g, '') : '#'} target="_blank" rel="noreferrer">Contact on WhatsApp ↗</a>}<span className="verified">● Listed on Hub</span></div></article>)}
          {!visibleListings.length && <div className="empty-state"><span>⌕</span><h3>No matching opportunities yet</h3><p>Try another search or location. New opportunities are added as the community grows.</p><button className="button button-outline" onClick={() => { setSearch(''); setTab('all'); setLocation('All Uganda'); }}>Clear filters</button></div>}
        </div>
      </section>

      <section className="how-section" id="how"><div><span className="section-kicker">SIMPLE. LOCAL. USEFUL.</span><h2>Opportunity is closer<br/>than you think.</h2><p>Whether you are looking for work, building a business or offering a skill, start with one connection.</p></div><div className="steps"><div className="step"><span>01</span><div><b>Discover</b><p>Explore opportunities that match your interests and location.</p></div></div><div className="step"><span>02</span><div><b>Connect</b><p>Reach out directly to the person or business behind a listing.</p></div></div><div className="step"><span>03</span><div><b>Grow</b><p>Share useful opportunities and help Uganda’s local economy grow.</p></div></div></div></section>

      <section className="cta-band"><div><span className="section-kicker">BE PART OF THE COMMUNITY</span><h2>Have an opportunity to share?</h2><p>Help someone take their next step. Post a job, business or service today.</p></div><button className="button button-dark" onClick={() => session ? setShowPost(true) : (setAuthMode('signup'), setShowAuth(true))}>Post for free <span>↗</span></button></section>
    </main>
    <footer><a className="brand footer-brand" href="#"><span className="brand-mark">OH</span><span>Opportunity <b>Hub Uganda</b></span></a><span>Connecting people to possibility. 🇺🇬</span><span>© {new Date().getFullYear()} Opportunity Hub Uganda</span></footer>

    {notice && <div className="toast" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}

    {showAuth && <div className="modal-backdrop" onClick={() => setShowAuth(false)}><div className="modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShowAuth(false)}>×</button><span className="section-kicker">WELCOME TO THE HUB</span><h2>{authMode === 'signup' ? 'Create your account' : 'Welcome back'}</h2><p>{authMode === 'signup' ? 'Join the community and get connected.' : 'Sign in to manage your opportunities.'}</p><form onSubmit={submitAuth}>{authMode === 'signup' && <><label>Full name<input required value={authForm.name} onChange={e => setAuthForm({...authForm,name:e.target.value})} placeholder="Your full name"/></label><label>Phone number<input value={authForm.phone} onChange={e => setAuthForm({...authForm,phone:e.target.value})} placeholder="+256..."/></label></>}<label>Email address<input required type="email" value={authForm.email} onChange={e => setAuthForm({...authForm,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input required minLength="6" type="password" value={authForm.password} onChange={e => setAuthForm({...authForm,password:e.target.value})} placeholder="At least 6 characters"/></label><button className="button button-primary modal-submit" disabled={busy}>{busy ? 'Please wait...' : authMode === 'signup' ? 'Create account' : 'Sign in'}</button></form><div className="modal-switch">{authMode === 'signup' ? 'Already have an account?' : 'New to Opportunity Hub?'} <button onClick={() => setAuthMode(authMode === 'signup' ? 'signin' : 'signup')}>{authMode === 'signup' ? 'Sign in' : 'Create account'}</button></div></div></div>}

    {showPost && <div className="modal-backdrop" onClick={() => setShowPost(false)}><div className="modal post-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShowPost(false)}>×</button><span className="section-kicker">SHARE WITH THE COMMUNITY</span><h2>Post an opportunity</h2><p>Listings are reviewed before they become public.</p><form onSubmit={submitListing}><label>Opportunity type<select value={postForm.listing_type} onChange={e => setPostForm({...postForm,listing_type:e.target.value})}><option value="job">Job</option><option value="business">Business</option><option value="service">Service</option></select></label><label>Title<input required maxLength="120" value={postForm.title} onChange={e => setPostForm({...postForm,title:e.target.value})} placeholder="What are you offering?"/></label><label>Category<input value={postForm.category} onChange={e => setPostForm({...postForm,category:e.target.value})} placeholder="e.g. Retail, Transport, Design"/></label><label>Location<input required value={postForm.location} onChange={e => setPostForm({...postForm,location:e.target.value})} placeholder="Town or district"/></label><label>Description<textarea rows="4" required value={postForm.description} onChange={e => setPostForm({...postForm,description:e.target.value})} placeholder="Describe the opportunity clearly..."/></label><label>Contact phone<input required value={postForm.contact_phone} onChange={e => setPostForm({...postForm,contact_phone:e.target.value})} placeholder="+256..."/></label><label>WhatsApp number<input value={postForm.whatsapp_number} onChange={e => setPostForm({...postForm,whatsapp_number:e.target.value})} placeholder="+256... (optional)"/></label><button className="button button-primary modal-submit" disabled={busy}>{busy ? 'Submitting...' : 'Submit for review'}</button></form></div></div>}
  </div>;
}

export default App;