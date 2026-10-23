export const metadata = {title:"Help — TuneAndSlam",description:"Microphone, offline installation and account troubleshooting for TuneAndSlam."};
export default function HelpPage() {
  return <main id="main" className="shell"><section className="intro"><p className="eyebrow">GET BACK TO PLAYING</p><h1>A little <span>help.</span></h1><p>Quick checks for your guitar tools.</p></section>
    <section className="panel help-panel">
      <h2>Microphone and tuning</h2><p>Open the app over HTTPS or localhost and choose Start microphone. Allow microphone access in your browser. If access was denied, change the site permission and try again.</p>
      <p>Pluck one string and mute the others. If the input meter moves but no pitch appears, let the note ring and try moving the phone closer. Microphone details show input level and a candidate frequency to help distinguish input problems from recognition problems.</p>
      <p>Choose a string manually when changing to a very different tuning. For song links, tune the open strings before adding a capo. The microphone stops when you leave or hide the page.</p>
      <h2>Chord listening practice</h2><p>Use standard tuning, strum the shown chord once and let it fade before trying again. Recognition works best with all intended strings ringing and little background sound. An unplugged electric guitar may need to be close to the phone. The result is practice guidance and can be wrong when strings are muted, noisy or out of tune.</p>
      <h2>Offline use and updates</h2><p>Wait for Ready offline before disconnecting. Use Update &amp; reload when offered to load the latest saved version. Updates stop active audio; save tuning edits first. Clearing browser data removes offline files and local custom tunings.</p>
      <h2>Accounts and favorites</h2><p>Google sign-in and cloud favorites need internet access and an enabled account service. If the service is unavailable, the tuner and practice tools still work. Refresh account after reconnecting. A failed save is not queued for later.</p>
      <h2>Where your data goes</h2><p>Tuner and chord-practice audio is processed on your device and is not recorded or uploaded by TuneAndSlam. Practice results last only for the current page session. Custom tunings are stored in this browser. If you sign in, the account service stores your Google identifier, display name and favorites. Signing out does not delete local custom tunings.</p>
      <h2>Sound playback</h2><p>Use the play or start button to enable audio. Check device volume and audio output if you cannot hear the clicks or reference notes. Playback stops when the app is hidden or audio is interrupted.</p>
    </section>
    <nav className="offline-links" aria-label="Tools"><a href="/tuner/">Tuner</a><a href="/account/">Account</a><a href="/chord-trainer/">Practice</a><a href="/chord-listening/">Chord listening</a></nav>
  </main>;
}
