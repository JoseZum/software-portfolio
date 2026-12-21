// Charges for the small roll of arms. Each animal fits a 100 by 95 field.
const postgresql = `
  <g stroke="#41322b" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#6889a1" d="M46 22C24 -7 1 6 4 29Q6 42 14 53Q21 68 36 54L55 33Z"/>
    <path fill="#6889a1" d="M54 19C74 0 94 3 96 20Q97 38 80 57Q72 63 60 53L46 34Z"/>
    <path fill="#3f5c79" stroke-width="1.8" d="M27 25Q19 16 11 21Q17 22 17 31L22 44Q23 51 33 47ZM71 22Q84 14 89 22Q84 20 81 30Q79 47 68 47Z"/>
    <path fill="#809cb0" d="M24 26Q25 10 45 8C61 5 74 15 74 28Q68 35 71 45Q71 57 56 63C54 82 59 84 69 77Q75 74 80 67L88 73C82 86 66 95 54 91Q39 89 39 63Q24 58 25 43Q28 37 24 26Z"/>
    <path fill="#4c6b83" stroke="none" d="M54 12Q70 19 63 39L58 43L52 67Q49 86 66 82Q41 96 46 60L52 46Q60 26 54 12Z"/>
    <path fill="#fff4d1" stroke-width="2.3" d="M38 53Q24 58 7 45Q13 67 40 62ZM59 52Q73 56 90 41Q85 63 56 61Z"/>
    <path fill="#fff4d1" stroke-width="2" d="M29 34Q36 31 42 39Q32 43 29 34ZM54 39Q59 31 67 33Q64 41 54 39Z"/>
    <path fill="#30241e" stroke="none" d="M35 34A3 3 0 1 1 34.9 34M60 33A3 3 0 1 1 59.9 33"/>
    <path fill="#d4a14c" stroke-width="2" d="M37 13Q47 16 59 11L49 29Z"/>
    <path fill="none" stroke-width="1.7" d="M30 29Q35 27 43 33M54 33Q57 28 65 29M40 48L39 61M57 48L56 61M44 47L51 46M44 53L49 53M42 68L48 68M43 73L46 73M46 82L50 78M58 87L59 83M70 81L72 84M79 70L84 74"/>
    <path fill="none" stroke="#f7dda2" stroke-width="1.6" d="M10 16Q15 9 22 12M77 13L84 14M32 21Q36 17 39 18M44 59L43 64M24 37L27 39"/>
  </g>`

const mysql = `
  <g stroke="#41322b" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#e4ba5e" d="M32 25Q40 6 63 3L56 12Q70 5 79 11L71 18Q84 16 88 24L79 30L86 34L80 45L60 27Z"/>
    <path fill="#3475a0" d="M7 41L17 31Q16 17 37 15C68 8 91 36 79 61Q75 72 64 76L60 69C88 36 54 30 37 39Q29 47 16 46L6 49Q2 44 7 41Z"/>
    <path fill="#214d78" stroke="none" d="M31 40Q47 29 62 34C78 38 81 59 63 72L62 69C83 41 58 33 39 40L23 45Z"/>
    <path fill="#edc96f" d="M68 74Q62 66 49 59Q41 53 38 45Q33 60 45 68L54 73Q36 74 28 89Q39 85 50 90Q62 94 68 74Z"/>
    <path fill="#e7bc55" d="M37 35Q28 40 16 37L7 42L4 49L15 46Q32 46 37 35ZM51 31C54 44 44 52 27 55Q36 49 36 39Q44 39 51 31Z"/>
    <path fill="#fff6d2" stroke-width="2.2" d="M20 28Q25 20 35 23Q29 32 20 28Z"/>
    <path fill="#2c271f" stroke="none" d="M26 22A3.5 3.5 0 1 1 25.9 22"/>
    <path fill="none" stroke-width="1.7" d="M10 43L24 40M40 20Q35 29 40 34M46 20Q41 25 44 29M48 11L43 15M63 11L58 15M75 21L71 22M81 31L78 31M58 70L43 59M58 77L42 82M58 81L51 87M46 39L40 47"/>
    <path fill="none" stroke="#c5d6d3" stroke-width="1.9" d="M52 20Q53 25 47 26M59 22Q59 29 53 29M67 26Q65 32 60 32M72 32Q70 36 66 37M77 39Q75 43 72 43M77 49L74 51M31 18L24 20"/>
  </g>`

const docker = `
  <g stroke="#41322b" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.7">
    <path fill="#cf994a" d="M24 49L23 35L39 35L39 21L55 20L55 7L70 8L71 35L85 34L86 50Z"/>
    <path fill="#af4836" stroke-width="2.1" d="M39 35L55 35L55 49L40 49ZM55 20L70 20L71 34L55 35Z"/>
    <path fill="none" stroke-width="2.1" d="M39 35L70 34M71 35L71 49M55 19L55 35M39 36L40 49M55 35L55 49"/>
    <path fill="none" stroke="#fff2bc" stroke-width="1.8" d="M27 39L28 45M32 39L33 45M44 25L44 30M49 25L49 30M60 11L60 16M65 11L65 16M60 40L60 45M65 40L65 45M76 39L77 44M81 39L81 44"/>
    <path fill="#334e71" d="M19 51Q23 48 37 49L85 48Q97 46 96 54Q92 76 62 81Q31 83 21 65L16 54Q13 46 4 42Q10 40 14 42Q12 29 19 24Q26 31 19 51Z"/>
    <path fill="#ffefc6" stroke-width="2.2" d="M31 64Q56 79 94 57Q88 80 55 82Q40 81 31 64Z"/>
    <path fill="#567996" d="M33 56Q41 57 49 58Q43 71 23 72Q36 64 33 56Z"/>
    <path fill="#fff9df" stroke-width="1.9" d="M72 54Q78 50 83 55Q77 63 72 54Z"/>
    <path fill="#342a25" stroke="none" d="M78 52A3 3 0 1 1 77.9 52"/>
    <path fill="none" stroke-width="1.7" d="M53 73L57 78M60 72L65 77M68 71L72 75M76 68L80 71M83 65L86 67"/>
    <path fill="none" stroke="#adc6cb" stroke-width="1.6" d="M24 54L29 53M54 55L65 54M50 60L60 60M18 29L17 36M33 66L42 60"/>
    <path fill="none" stroke="#365679" stroke-width="2.7" d="M12 83Q17 84 23 79Q34 88 43 82Q53 89 65 84Q76 90 86 81M32 89Q39 93 45 89Q51 94 60 90"/>
  </g>`

module.exports = { postgresql, mysql, docker }
