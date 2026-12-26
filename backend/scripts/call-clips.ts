/** Prints the clips to record for the phone calls: `npm run calls:clips`. Upload each to AwajDigital under its name. */
import { CLIPS } from '../src/telephony/call-script.js'

for (const [name, text] of Object.entries(CLIPS)) console.log(`${name}\t${text}`)
