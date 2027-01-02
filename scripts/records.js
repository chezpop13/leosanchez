/* ==========================================================================
   RECORDS: edit this file to add, remove or reorder records.

   The site builds the left menu, the record, the info panel and the grid view
   from this list, in this order. To add a record, copy one { ... } block
   (including the comma after it), paste it where you want it, and edit it.

   name         Shown in the left menu and the grid.
   audio        Path to the audio file.
   gridStart    Where the song starts when hovered in the grid view, as
                minutes:seconds, for example '1:23'. Add hundredths if you need
                them: '1:23:45'. In the record view songs start from 0:00,
                unless opened from a hovered tile, which carries on playing.
   image        Picture in the center of the record. Square works best;
                it is cropped to a circle on the record and a square in the grid.
                Any web format (jpg, png, svg, webp).
   color        Center color, shown behind the image or if there is no image.
   description  Text at the top of the info panel. Its first line also shows
                next to the name in the list view, cut off with … if too long.
   details      The groups under the description. Name them anything you like,
                and use as many or as few as you want:
                  one value:       Year: '2026',
                  several values:  Role: ['Mixer', 'Guitarist'],
                  name with space: 'Recorded at': 'Home studio',
                The list view shows Year, Hardware and Software, so keep
                those names as they are.

   Text goes inside `backticks` or 'single quotes'. Use backticks if the text
   contains an apostrophe.
   ========================================================================== */

const RECORDS = [
  {
    name: `Lithograph`,
    audio: 'audio/Lithograph.mp3',
    gridStart: '0:41',
    image: 'images/Lithograph.jpg',
    color: '#3f74c9',
    description: `Recorded drums using Blumlein ribbon overhead mic to capture a realistic picture of the whole kit while smoothing harsh cymbals, in addition to close and room mics for reinforcement and spatial placement respectively. Processed bass using parallel distortion. Vocals were processed using a combination of EQ and emulations of 1176 compressors and EL Distressors before being sent to a room reverb similar to the room captured in the drum recording.`,
    details: {
      Year: '2025-2026',
      Role: ['Recording Engineer', 'Mix Engineer', 'Songwriter', 'Guitarist', 'Drummer' ],
      Hardware: ['Blackstar HT Club 40', 'AEA R88', 'EV RE20', 'Sennheiser MD421', 'AKG 2112', 'Neumann BCM 104', 'Neumann TLM 103', 'U47 Clone'],
      Software: ['Pro Tools', 'Ableton Live']
    },
  },

  {
    name: `I Miss Summer`,
    audio: 'audio/IMS.mp3',
    gridStart: '0:00',
    image: 'images/IMSCover.jpeg',
    color: '#3f74c9',
    description: `Song Recorded during summer of 2025 for Terra Flora`,
    details: {
      Year: '2025-2026',
      Role: ['Recording Engineer','Songwriter', 'Guitarist',],
      Hardware: ['Blackstar HT Club 40',],
      Software: ['Pro Tools', 'Ableton Live']
    },
  },

  {
    name: `Fuss`,
    audio: 'audio/Fuss.mp3',
    gridStart: '0:00',
    image: 'images/IMSCover.jpeg',
    color: '#3f74c9',
    description: `Song Recorded during summer of 2025 for Terra Flora`,
    details: {
      Year: '2025-2026',
      Role: ['Recording Engineer','Songwriter', 'Guitarist',],
      Hardware: ['Blackstar HT Club 40',],
      Software: ['Pro Tools', 'Ableton Live']
    },
  },

  {
    name: `Corkboard`,
    audio: 'audio/LSanchez_SongwritingProject3_FINAL.wav',
    gridStart: '1:27',
    image: 'images/Corkboard.jpg',
    color: '#3f74c9',
    description: `Recorded guitar, bass, and vocals, and Reinforced programmed drums with samples, parallel compressed, and parallel saturated tracks. Used a combination of EQ, compression, and reverb to place each element in a space; Used different kinds of compressors for different tasks, including taming transients and section-to-section leveling.`,
    details: {
      Year: '2026',
      Role: ['Recording Engineer', 'Mix Engineer', 'Songwriter', 'Guitarist' ],
      Hardware: ['Blackstar HT Club 40', 'Barber Tone Press', 'Boss SD-1', 'EQD Arrows', 'EQD Avalanche Run', 'Beatiful Noise Endless Sleeper'],
      Software: 'Ableton Live',
    },
  },

  {
    name: `The Way Forward`,
    audio: 'audio/tappysongMASTER copy.wav',
    gridStart: '1:08',
    image: 'images/TheWayForward.png',
    color: '#8a5cc2',
    description: `Used Bitcrusher on guitars to act as distortion, adding grit and sheen before being amplified. Recorded drums with a spaced pair of small diaphragm condensers and close miking. Used narrow q EQ cuts to remove ringing from the snare drum. Used compressed reverb send to accentuate snare hits, and sent guitars to a similar sounding but uncompressed room reverb.  `,
    details: {
      Year: '2024',
      Role: ['Recording Engineer', 'Mix Engineer', 'Songwriter', 'Guitarist', 'Drummer'],
      Hardware: ['Sennheiser MD421', 'Shure SM57', 'Neumann KM 184 Pair', 'Shure Beta 52A', 'AKG C414'],
      Software: ['Pro Tools', 'Ableton Live']
    },
  },

  {
    name: `Detritus`,
    audio: 'audio/songwritingproject1_LSanchez_FinalDraft_.mp3',
    gridStart: '1:23',
    image: 'images/Detritus.jpg',
    color: '#d9a441',
    description: `Placeholder description for Detritus. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.`,
    details: {
      Year: '2026',
      Role: ['Recording Engineer', 'Mix Engineer', 'Songwriter', 'Guitarist' ],
      Hardware: ['Blackstar HT Club 40', 'Barber Tone Press', 'Boss SD-1', 'EQD Arrows', 'EQD Avalanche Run', 'Beatiful Noise Endless Sleeper'],
      Software: 'Ableton Live',
    },
  },

  {
    name: `Creature Song`,
    audio: 'audio/SongwritingProject2_LSanchez_FINAL.wav',
    gridStart: '2:26',
    image: 'images/i-miss-summer.svg',
    color: '#e2603f',
    description: `Placeholder description for Creature Song. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.`,
    details: {
      Year: '2026',
      Role: ['Recording Engineer', 'Mix Engineer', 'Songwriter', 'Guitarist' ],
      Hardware: ['Blackstar HT Club 40', 'Barber Tone Press', 'Boss SD-1', 'EQD Arrows', 'EQD Avalanche Run', 'Beatiful Noise Endless Sleeper'],
      Software: 'Ableton Live',
    },
  },

  {
    name: `Introduction`,
    audio: 'audio/LSanchez_SongrwitingProject4_Draft2.wav',
    gridStart: '3:02',
    image: 'images/Introduction.jpg',
    color: '#3f9a6b',
    description: `Placeholder description for Introduction. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.`,
    details: {
      Year: '2026',
      Role: ['Recording Engineer', 'Mix Engineer', 'Songwriter', 'Guitarist' ],
      Hardware: ['Blackstar HT Club 40', 'Barber Tone Press', 'Boss SD-1', 'EQD Arrows', 'EQD Avalanche Run', 'Beatiful Noise Endless Sleeper'],
      Software: 'Ableton Live',
      'Recorded at': 'Placeholder location',
    },
  },

  {
    name: `Untitled 01`,
    audio: 'audio/LSanchez_SongwritingProject3_FINAL.wav',
    gridStart: '0:00',
    image: 'images/untitled-01.svg',
    color: '#8a5cc2',
    description: `Placeholder description for Untitled 01. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.`,
    details: {
      Year: '2023',
      Role: ['Recording Engineer', 'Mix Engineer', 'Songwriter', 'Guitarist' ],
      Hardware: 'Placeholder hardware',
      Software: 'Ableton Live',
    },
  },
];
