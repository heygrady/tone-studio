import '@fontsource-variable/saira/wdth.css'
import './styles.css'
import { render } from '@solidjs/web'
import { App } from './App.js'

const root = document.querySelector('#app')
if (root) render(() => <App />, root)
