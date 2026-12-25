/**
 * Player - Audio Buffer Player
 *
 * Loads and plays audio files (mp3, wav, etc.).
 * Uses createSource with Registry integration.
 */

import { createSourceControl, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import * as Tone from 'tone'
import { createAudioNode } from '../primitives/createAudioNode.js'
import { registerSource } from '../primitives/createSource.js'
import type { PlayerProps } from './props.js'

// Re-export props type for consumers
export type { PlayerProps } from './props.js'

/**
 * Audio buffer player.
 *
 * Loads audio files and plays them. The url is treated as constructor-only -
 * to change the audio file, remount the component.
 *
 * The player will only respond to start() when the buffer is loaded.
 *
 * @example
 * ```tsx
 * // Auto-start when loaded
 * <Player
 *   id="sample"
 *   url="/audio/loop.mp3"
 *   autoStart
 *   onLoad={() => console.log('Loaded!')}
 * />
 *
 * // Looping player
 * <Player
 *   id="drum-loop"
 *   url="/audio/drums.wav"
 *   loop
 *   loopStart={0}
 *   loopEnd={4}
 * />
 *
 * // Control via Registry
 * const player = useSourceControl(() => 'drum-loop')
 * player()?.start()
 * player()?.stop()
 * ```
 */
export function Player(props: PlayerProps): JSX.Element {
  let loaded = false

  const { instance: player, Provider } = createAudioNode(props, {
    factory: (values) => {
      // Create player with URL and callbacks
      // URL is constructor-only, remount to change
      const playerNode = new Tone.Player({
        url: values.url,
        onload: () => {
          loaded = true
          props.onLoad?.()
          // Auto-start on load if requested
          if (props.autoStart) {
            playerNode.start()
          }
        },
        onerror: (error) => {
          props.onError?.(error)
        },
      })

      // Set initial property values
      if (values.playbackRate !== undefined) {
        playerNode.playbackRate = values.playbackRate
      }
      if (values.loop !== undefined) {
        playerNode.loop = values.loop
      }
      if (values.loopStart !== undefined) {
        playerNode.loopStart = values.loopStart
      }
      if (values.loopEnd !== undefined) {
        playerNode.loopEnd = values.loopEnd
      }
      if (values.fadeIn !== undefined) {
        playerNode.fadeIn = values.fadeIn
      }
      if (values.fadeOut !== undefined) {
        playerNode.fadeOut = values.fadeOut
      }
      if (values.reverse !== undefined) {
        playerNode.reverse = values.reverse
      }
      if (values.volume !== undefined) {
        playerNode.volume.value = values.volume
      }

      return playerNode
    },
    sync: (node, values) => {
      if (values.playbackRate !== undefined) {
        node.playbackRate = values.playbackRate
      }
      if (values.loop !== undefined) {
        node.loop = values.loop
      }
      if (values.loopStart !== undefined) {
        node.loopStart = values.loopStart
      }
      if (values.loopEnd !== undefined) {
        node.loopEnd = values.loopEnd
      }
      if (values.fadeIn !== undefined) {
        node.fadeIn = values.fadeIn
      }
      if (values.fadeOut !== undefined) {
        node.fadeOut = values.fadeOut
      }
      if (values.reverse !== undefined) {
        node.reverse = values.reverse
      }
      // Use safeRamp for smooth volume transitions
      if (values.volume !== undefined) {
        safeRamp(node.volume, values.volume, 0.1)
      }
    },
  })

  const control = createSourceControl(player)
  registerSource(() => props.id, {
    ...control,
    start: (time) => {
      if (loaded) control.start(time)
    },
    setParam: (param, value) => control.setParam(param, value),
  })

  return <Provider>{props.children}</Provider>
}
