import { reactive } from 'vue'

const DISPLAY_DURATION = 4000

export const activityAlert = reactive({
  message: '',
  type: 'success',
})

let timeoutId

export function showActivityAlert(message, type = 'success') {
  clearTimeout(timeoutId)
  activityAlert.message = message
  activityAlert.type = type
  timeoutId = setTimeout(() => {
    activityAlert.message = ''
    timeoutId = undefined
  }, DISPLAY_DURATION)
}
