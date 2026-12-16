<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <h1 class="text-3xl font-bold text-gray-900">{{ $t('admin.classSchedule') }}</h1>
      </div>
    </header>
    <main class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <!-- Breadcrumb -->
      <div class="px-4 py-6 sm:px-0">
        <Breadcrumb :items="breadcrumbItems" />
      </div>

      <div class="px-4 py-6 sm:px-0">
        <!-- Filter and Calendar Controls -->
        <div class="mb-6 hidden flex-col justify-between gap-4 md:flex md:flex-row md:items-center">
          <div class="flex items-center">
            <button @click="previousWeek" class="p-2 rounded-full hover:bg-gray-200">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h2 class="text-xl font-semibold text-gray-800 mx-4">{{ formattedWeekRange }}</h2>
            <button @click="nextWeek" class="p-2 rounded-full hover:bg-gray-200">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <div class="flex flex-wrap items-end gap-4">
            <!-- View mode -->
            <div>
              <span class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.scheduleViewMode') }}</span>
              <div class="inline-flex rounded-lg border border-gray-300 bg-white p-1 shadow-sm">
                <button
                  type="button"
                  :class="[
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    viewMode === 'cards' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:text-gray-900'
                  ]"
                  @click="setViewMode('cards')"
                >
                  {{ $t('admin.scheduleViewCards') }}
                </button>
                <button
                  type="button"
                  :class="[
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    viewMode === 'stacked' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:text-gray-900'
                  ]"
                  @click="setViewMode('stacked')"
                >
                  {{ $t('admin.scheduleViewStacked') }}
                </button>
              </div>
            </div>
            <!-- Student Filter -->
            <div class="w-full sm:w-64">
              <label for="studentFilter" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.filterByStudent') }}</label>
              <select 
                id="studentFilter" 
                v-model="selectedStudentId" 
                @change="fetchAppointments"
                class="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg shadow-sm"
              >
                <option value="">{{ $t('admin.allStudents') }}</option>
                <option v-for="student in students" :key="student.id" :value="student.id">
                  {{ student.name || student.displayName }}
                </option>
              </select>
            </div>
            <button 
              @click="today" 
              class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 whitespace-nowrap"
            >
              {{ $t('professor.today') }}
            </button>
          </div>
        </div>

        <!-- Loading State -->
        <div v-if="loading" class="flex justify-center items-center h-64">
          <svg class="animate-spin h-10 w-10 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>

        <MobileDayAgenda
          v-else
          show-professor
          allow-delete
          :title="mobileDayTitle"
          :appointments="mobileDay?.appointments || []"
          @previous="shiftMobileDay(-1)"
          @next="shiftMobileDay(1)"
          @today="today"
          @presence="registerPresence"
          @evolution="openEvolution"
          @reschedule="openReschedule"
          @delete="deleteAppointment"
          @schedule="openMobileSchedule"
        />

        <!-- Weekly Calendar -->
        <div v-if="!loading" class="hidden overflow-hidden rounded-lg bg-white shadow md:block">
          <!-- Calendar Header -->
          <div class="grid gap-px bg-gray-200 border-b" :style="{ gridTemplateColumns: weekColumnTemplate }">
            <button
              v-for="(day, index) in weekDays"
              :key="index"
              type="button"
              class="py-2 text-center bg-white hover:bg-gray-50 cursor-pointer"
              :aria-expanded="!isDayCollapsed(index)"
              :title="isDayCollapsed(index) ? $t('common.expandDay', { day: day.fullDayName }) : $t('common.collapseDay', { day: day.fullDayName })"
              @click="toggleDayColumn(index)"
            >
              <div
                v-if="!isDayCollapsed(index)"
                class="text-sm font-semibold"
                :class="{
                  'text-gray-700': index !== 0 && index !== 6,
                  'text-red-500': index === 0 || index === 6
                }"
              >
                {{ day.dayName }}
              </div>
              <div
                :class="[
                  'text-sm font-medium w-7 h-7 mx-auto flex items-center justify-center rounded-full',
                  isDayCollapsed(index) ? '' : 'mt-1',
                  day.isToday ? 'bg-indigo-600 text-white' : (index === 0 || index === 6) ? 'text-red-500' : 'text-gray-900'
                ]"
              >
                {{ day.dayNumber }}
              </div>
            </button>
          </div>

          <!-- Calendar Days -->
          <div class="grid gap-px bg-gray-200" :style="{ gridTemplateColumns: weekColumnTemplate }">
            <div 
              v-for="(day, index) in weekDays" 
              :key="index"
              data-testid="schedule-day-cell"
              :class="[
                'relative',
                isDayCollapsed(index) ? 'cursor-pointer p-1' : 'p-3',
                isDayCollapsed(index) || viewMode === 'cards' ? 'min-h-[300px]' : 'min-h-[220px]',
                { 'bg-indigo-50': day.isToday },
                { 'bg-white': !day.isToday && index !== 0 && index !== 6 },
                { 'bg-red-50': !day.isToday && (index === 0 || index === 6) }
              ]"
              @click="onDayCellClick(day, index, $event)"
            >
              <div
                v-if="isDayCollapsed(index)"
                class="flex min-h-[280px] flex-col items-center justify-center gap-3"
              >
                <span
                  class="text-sm font-semibold tracking-wide [writing-mode:vertical-rl]"
                  :class="index === 0 || index === 6 ? 'text-red-500' : 'text-gray-700'"
                >
                  {{ day.fullDayName }}
                </span>
                <span
                  v-if="day.appointments.length"
                  class="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-medium text-white"
                >
                  {{ day.appointments.length }}
                </span>
              </div>
              <div v-else class="space-y-2 overflow-y-auto pr-1 max-h-[calc(100vh-18rem)]">
                <div
                  v-if="day.appointments.length === 0"
                  class="text-xs text-gray-400 italic text-center mt-2 cursor-pointer hover:text-gray-600"
                >
                  {{ $t('professor.noClasses') }} - {{ $t('professor.clickToSchedule') }}
                </div>

                <!-- Cards view: students at the same time sit side by side -->
                <template v-if="viewMode === 'cards'">
                  <div
                    v-for="group in day.stackedGroups"
                    :key="group.key"
                    class="flex flex-wrap gap-1"
                  >
                    <div
                      v-if="group.appointments.length > 1"
                      class="w-full text-[11px] font-semibold text-gray-700"
                    >
                      {{ formatTimeRange(group.time, group.duration) }}
                    </div>
                    <div
                      v-for="appointment in group.appointments"
                      :key="appointment.id"
                      data-schedule-item
                      :data-appointment-id="appointment.id"
                      class="min-w-0 grow shrink-0 basis-[calc(33.333%-0.25rem)] overflow-hidden p-2 text-xs rounded-md border-l-4 shadow-sm relative cursor-pointer hover:shadow-md transition-shadow"
                      :class="appointmentCardClass(appointment)"
                      :style="appointmentCardStyle(appointment)"
                      @click.stop="toggleDropdown(appointment.id)"
                    >
                      <div class="font-medium flex items-center justify-between">
                        <div class="relative flex-1 min-w-0">
                          <div class="text-sm truncate" :title="appointmentCardTitle(appointment)">
                            {{ appointment.studentName }}
                            <span v-if="appointment.experimental" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-800">
                              {{ $t('professor.experimental') }}
                            </span>
                            <span v-if="appointment.retroactive" class="ml-1 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-violet-100 text-violet-800">
                              {{ $t('professor.retroactive') }}
                            </span>
                          </div>
                          <div class="text-xs text-gray-600 mt-1 truncate">{{ appointment.professorName }}</div>
                          <ScheduleAppointmentMenu
                            :appointment="appointment"
                            :open="openDropdownId === appointment.id"
                            :dropdown-style="dropdownStyle"
                            :allow-evolution="authStore.isAdmin"
                            @register="registerPresence"
                            @reschedule="openReschedule"
                            @evolution="openEvolution"
                            @delete="deleteAppointment"
                          />
                        </div>
                        <span v-if="appointment.present !== null && appointment.present !== undefined" class="ml-2 shrink-0">
                          <span v-if="appointment.present" class="text-green-600">✓</span>
                          <span v-else class="text-red-600">✗</span>
                        </span>
                      </div>
                      <div v-if="group.appointments.length === 1" class="mt-1">
                        <span class="block truncate font-semibold">{{ formatTimeRange(appointment.time, appointment.duration) }}</span>
                      </div>
                    </div>
                  </div>
                </template>

                <!-- Stacked view: group students at the same time -->
                <template v-else>
                  <div
                    v-for="group in day.stackedGroups"
                    :key="group.key"
                    data-schedule-item
                    class="rounded-md border border-gray-200 bg-white shadow-sm overflow-hidden"
                    :class="group.appointments.length > 1 ? 'ring-1 ring-indigo-200' : ''"
                  >
                    <div class="flex items-center justify-between gap-2 border-b border-gray-100 bg-gray-50 px-2 py-1.5">
                      <span class="text-xs font-semibold text-gray-800">
                        {{ formatTimeRange(group.time, group.duration) }}
                      </span>
                      <span
                        v-if="group.appointments.length > 1"
                        class="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-medium text-indigo-700"
                      >
                        {{ $t('admin.scheduleStudentsAtTime', { count: group.appointments.length }) }}
                      </span>
                    </div>
                    <div class="flex flex-wrap">
                      <div
                        v-for="appointment in group.appointments"
                        :key="appointment.id"
                        :data-appointment-id="appointment.id"
                        class="flex min-w-0 grow shrink-0 basis-1/3 cursor-pointer items-center justify-between gap-2 overflow-hidden border-l-4 px-2 py-1.5 text-xs"
                        :class="appointmentCardClass(appointment)"
                        :style="appointmentCardStyle(appointment)"
                        @click.stop="toggleDropdown(appointment.id)"
                      >
                        <div class="relative min-w-0 flex-1">
                          <div class="truncate text-sm font-medium" :title="appointmentCardTitle(appointment)">
                            {{ appointment.studentName }}
                            <span v-if="appointment.experimental" class="ml-1 inline-flex items-center rounded bg-amber-100 px-1 py-0.5 text-[10px] font-medium text-amber-800">
                              {{ $t('professor.experimental') }}
                            </span>
                            <span v-if="appointment.retroactive" class="ml-1 inline-flex items-center rounded bg-violet-100 px-1 py-0.5 text-[10px] font-medium text-violet-800">
                              {{ $t('professor.retroactive') }}
                            </span>
                          </div>
                          <div class="truncate text-[11px] text-gray-500">{{ appointment.professorName }}</div>
                          <ScheduleAppointmentMenu
                            :appointment="appointment"
                            :open="openDropdownId === appointment.id"
                            :dropdown-style="dropdownStyle"
                            :allow-evolution="authStore.isAdmin"
                            @register="registerPresence"
                            @reschedule="openReschedule"
                            @evolution="openEvolution"
                            @delete="deleteAppointment"
                          />
                        </div>
                        <span v-if="appointment.present !== null && appointment.present !== undefined" class="shrink-0">
                          <span v-if="appointment.present" class="text-green-600">✓</span>
                          <span v-else class="text-red-600">✗</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Schedule New Class Modal -->
      <div v-if="showScheduleModal" class="fixed inset-0 overflow-y-auto h-full w-full z-50" @click.self="closeScheduleModal">
        <div class="relative mx-auto min-h-full w-full max-w-2xl bg-white p-5 max-md:rounded-none md:top-10 md:my-10 md:min-h-0 md:rounded-lg" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);">
          <div class="mt-3">
            <h3 class="text-lg font-medium text-gray-900 mb-4">{{ $t('professor.scheduleNewClass') }}</h3>
            <form @submit.prevent="scheduleClass">
              <!-- Experimental Toggle -->
              <div class="mb-4">
                <label class="flex items-center cursor-pointer">
                  <div class="relative">
                    <input type="checkbox" v-model="isExperimental" class="sr-only" />
                    <div :class="[
                      'block w-10 h-6 rounded-full transition-colors',
                      isExperimental ? 'bg-amber-500' : 'bg-gray-300'
                    ]"></div>
                    <div :class="[
                      'dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform',
                      isExperimental ? 'translate-x-4' : ''
                    ]"></div>
                  </div>
                  <span class="ml-3 text-sm font-medium text-gray-700">{{ $t('professor.experimentalClass') }}</span>
                </label>
                <p class="mt-1 text-xs text-gray-500">{{ $t('professor.experimentalClassDesc') }}</p>
              </div>

              <!-- Student Selection (regular) -->
              <div v-if="!isExperimental" class="mb-4">
                <label for="student" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.selectStudent') }}</label>
                <select 
                  id="student" 
                  v-model="selectedStudent" 
                  required
                  class="block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg shadow-sm"
                >
                  <option value="">{{ $t('professor.selectAStudent') }}</option>
                  <option v-for="student in students" :key="student.id" :value="student.id">
                    {{ student.name || student.displayName }}
                  </option>
                </select>
              </div>

              <div v-if="selectedStudentNeedsPlanPicker" class="mb-4">
                <label for="classPlan" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.schedulePlanLabel') }}</label>
                <select
                  id="classPlan"
                  data-testid="class-plan-select"
                  v-model="selectedClassPlanId"
                  required
                  class="block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg shadow-sm"
                >
                  <option
                    v-if="selectedStudentMonthlyPlan"
                    :value="selectedStudentMonthlyPlan.id"
                  >
                    {{ selectedStudentMonthlyPlan.title }} ({{ $t('admin.monthlyPlanShort') }})
                  </option>
                  <option
                    v-for="plan in selectedStudentOnDemandPlans"
                    :key="plan.id"
                    :value="plan.id"
                  >
                    {{ plan.title }} ({{ $t('admin.onDemand') }})
                  </option>
                </select>
                <p v-if="selectedStudentOnDemandPlans.length" class="mt-1 text-xs text-gray-500">{{ $t('admin.schedulePlanHint') }}</p>
              </div>

              <!-- Experimental Student Name + Price -->
              <div v-if="isExperimental" class="mb-4">
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label for="experimentalName" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.experimentalStudentName') }}</label>
                    <input 
                      type="text" 
                      id="experimentalName"
                      v-model="experimentalStudentName"
                      required
                      :placeholder="$t('professor.experimentalNamePlaceholder')"
                      class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-lg p-3"
                    />
                  </div>
                  <div>
                    <label for="experimentalPrice" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.experimentalPrice') }}</label>
                    <input 
                      type="number" 
                      id="experimentalPrice"
                      v-model.number="experimentalPrice"
                      required
                      min="0"
                      step="0.01"
                      :placeholder="$t('professor.experimentalPricePlaceholder')"
                      class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-lg p-3"
                    />
                  </div>
                </div>
              </div>

              <!-- Professor Selection -->
              <div class="mb-4">
                <label for="professor" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.professor') }}</label>
                <select 
                  id="professor" 
                  v-model="selectedProfessor" 
                  required
                  class="block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg shadow-sm"
                >
                  <option value="">{{ $t('professor.selectAProfessor') }}</option>
                  <option v-for="professor in professors" :key="professor.id" :value="professor.id">
                    {{ professor.name || professor.displayName }}
                  </option>
                </select>
                <p v-if="selectedStudentIsOnDemand" class="mt-1 text-xs text-gray-500">{{ $t('admin.professorChosenPerClass') }}</p>
              </div>

              <!-- Date and Time -->
              <div class="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label for="classDate" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.classDate') }}</label>
                  <input 
                    type="date" 
                    id="classDate"
                    v-model="selectedDate"
                    required
                    class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-lg p-3"
                  />
                  <p v-if="isPastScheduleDate" class="mt-1 text-xs text-violet-700">{{ $t('professor.retroactiveClassHint') }}</p>
                </div>
                <div>
                  <label for="startTime" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.startTime') }}</label>
                  <input 
                    type="time" 
                    id="startTime"
                    v-model="startTime"
                    required
                    class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-lg p-3"
                  />
                </div>
              </div>

              <!-- Duration -->
              <div class="mb-4">
                <label for="duration" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.classDuration') }}</label>
                <div class="flex items-center">
                  <input 
                    type="number" 
                    id="duration"
                    v-model.number="duration"
                    min="1"
                    step="1"
                    required
                    class="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-lg p-3"
                  />
                  <span class="ml-2 text-sm text-gray-500">{{ $t('professor.minutes') }}</span>
                </div>
                <div class="mt-2 flex flex-wrap gap-2">
                  <button 
                    v-for="minutes in durationPresets"
                    :key="minutes"
                    type="button"
                    @click="duration = minutes"
                    class="inline-flex items-center px-2.5 py-1.5 border text-xs font-medium rounded"
                    :class="Number(duration) === minutes ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'"
                  >
                    {{ minutes }} min
                  </button>
                </div>
              </div>

              <!-- Schedule Period (hidden for experimental and on-demand) -->
              <div v-if="!isExperimental && !selectedStudentIsOnDemand && !isPastScheduleDate" class="mb-4">
                <label for="schedulePeriod" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('professor.schedulePeriod') }}</label>
                <select 
                  id="schedulePeriod" 
                  v-model="schedulePeriod" 
                  class="block w-full pl-3 pr-10 py-3 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg shadow-sm"
                >
                  <option value="once">{{ $t('professor.once') }}</option>
                  <option value="weekly">{{ $t('professor.everyWeek') }}</option>
                  <option value="monthly">{{ $t('professor.entireMonth') }}</option>
                  <option value="yearly">{{ $t('professor.entireYear') }}</option>
                </select>
                <p class="mt-1 text-xs text-gray-500">{{ $t('professor.schedulePeriodDescription') }}</p>
              </div>

              <!-- Actions -->
              <div class="flex justify-end space-x-3">
                <button 
                  type="button"
                  @click="closeScheduleModal"
                  class="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  {{ $t('common.cancel') }}
                </button>
                <button 
                  type="submit"
                  :disabled="isSubmitting"
                  class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {{ isSubmitting ? $t('professor.scheduling') : $t('professor.scheduleClassButton') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <RescheduleClassModal
        :open="showRescheduleModal"
        :appointment="selectedAppointment"
        :submitting="isRescheduling"
        @close="closeRescheduleModal"
        @submit="submitReschedule"
      />

      <!-- Attendance Modal -->
      <div v-if="showAttendanceModal" class="fixed inset-0 overflow-y-auto h-full w-full z-50" @click.self="closeAttendanceModal">
        <div class="relative top-20 mx-auto p-5 w-96 rounded-lg bg-white" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);">
          <div class="mt-3">
            <h3 class="text-lg font-medium text-gray-900 mb-4">{{ $t('professor.registerAttendance') }}</h3>
            <p class="text-sm text-gray-600 mb-2">{{ selectedAppointment?.studentName }}</p>
            <p class="text-xs text-gray-500 mb-4">{{ selectedAppointment?.professorName }}</p>
            <div class="flex flex-col space-y-3">
              <button
                @click="markAttendance(true)"
                :class="[
                  'w-full inline-flex justify-center items-center px-4 py-2 border text-sm font-medium rounded-md',
                  selectedAppointment?.present === true
                    ? 'bg-green-100 text-green-800 border-green-300'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-green-50'
                ]"
              >
                {{ $t('common.present') }}
              </button>
              <button
                @click="markAttendance(false)"
                :class="[
                  'w-full inline-flex justify-center items-center px-4 py-2 border text-sm font-medium rounded-md',
                  selectedAppointment?.present === false
                    ? 'bg-red-100 text-red-800 border-red-300'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-red-50'
                ]"
              >
                {{ $t('common.absent') }}
              </button>
              <button
                @click="closeAttendanceModal"
                class="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                {{ $t('common.cancel') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>

    <ConfirmModal
      :open="Boolean(appointmentToDelete)"
      :title="t('common.delete')"
      :message="t('professor.confirmDeleteClass')"
      :loading="deletingAppointment"
      @cancel="appointmentToDelete = null"
      @confirm="confirmDeleteAppointment"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../stores/auth';
import { useScheduleStore } from '../../stores/schedule';
import { usePaymentsStore } from '../../stores/payments';
import { useStudentsStore } from '../../stores/students';
import { useAttendanceStore } from '../../stores/attendance';
import Breadcrumb from '@/components/Breadcrumb.vue';
import ScheduleAppointmentMenu from '@/components/admin/ScheduleAppointmentMenu.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';
import RescheduleClassModal from '@/components/schedule/RescheduleClassModal.vue';
import { 
  startOfWeek, 
  endOfWeek, 
  addDays, 
  format, 
  isSameDay, 
  parseISO,
  add,
  startOfDay,
  isToday,
  isAfter,
  addWeeks,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear
} from 'date-fns';
import { 
  dateToFirebaseTimestamp, 
  firebaseTimestampToLocalDate, 
  createNormalizedDate, 
  formatDateYYYYMMDD,
  isSameDay as dateUtilsIsSameDay 
} from '../../utils/dateUtils';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useCollapsibleWeekDays } from '../../composables/useCollapsibleWeekDays';
import MobileDayAgenda from '@/components/schedule/MobileDayAgenda.vue';
import { appointmentScheduleSlot, dropdownStyleForAnchor, groupAppointmentsByTimeSlot } from '../../utils/scheduleSlots';
import { colorForPlan, planCardStyle } from '../../utils/planColors';
import { useStudentPlansStore } from '../../stores/studentPlans';
import {
  enrichStudentWithPlans,
  getStudentMonthlyPlan,
  getStudentOnDemandPlans,
  isOnDemandPlan,
  studentHasOnDemandPlan
} from '../../utils/studentPlans';
import { ptBR, enUS } from 'date-fns/locale';
import esLocale from 'date-fns/locale/es';
import frLocale from 'date-fns/locale/fr';

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const scheduleStore = useScheduleStore();
const paymentsStore = usePaymentsStore();
const studentsStore = useStudentsStore();
const studentPlansStore = useStudentPlansStore();
const attendanceStore = useAttendanceStore();

const SCHEDULE_VIEW_MODE_KEY = 'adminScheduleViewMode';

// State
const viewMode = ref(localStorage.getItem(SCHEDULE_VIEW_MODE_KEY) || 'cards');
const loading = ref(false);
const currentDate = ref(new Date());
const selectedStudentId = ref('');
const students = ref([]);
const companyPlans = ref([]);
const professors = ref([]);
const appointments = ref([]);
const scheduledClasses = ref([]);

// Modal states
const showScheduleModal = ref(false);
const showAttendanceModal = ref(false);
const showRescheduleModal = ref(false);
const isRescheduling = ref(false);
const selectedAppointment = ref(null);
const selectedDateForSchedule = ref(null);
const openDropdownId = ref(null);
const dropdownStyle = ref({});

// Schedule form state
const selectedStudent = ref('');
const selectedClassPlanId = ref('');
const selectedProfessor = ref('');
const selectedDate = ref(formatDateYYYYMMDD(new Date()));
const startTime = ref('');
const duration = ref(60);
const durationPresets = [30, 45, 50, 60, 90];
const schedulePeriod = ref('once'); // 'once', 'weekly', 'monthly', 'yearly'
const isSubmitting = ref(false);
const isExperimental = ref(false);
const experimentalStudentName = ref('');
const experimentalPrice = ref(null);
const { isDayCollapsed, toggleDayColumn, weekColumnTemplate } = useCollapsibleWeekDays();

// Breadcrumb
const breadcrumbItems = computed(() => {
  const path = route.path;
  const segments = path.split('/').filter(Boolean);
  
  return segments.map((segment, index) => {
    const path = '/' + segments.slice(0, index + 1).join('/');
    if (segment === 'admin' && authStore.isReception) {
      return { name: t('admin.receptionDashboard'), path: '/reception' };
    }
    const name = segment.charAt(0).toUpperCase() + segment.slice(1);
    return { name, path };
  });
});

const setViewMode = (mode) => {
  viewMode.value = mode;
  localStorage.setItem(SCHEDULE_VIEW_MODE_KEY, mode);
};

const planForAppointment = (appointment) => {
  if (!appointment?.studentId || appointment.experimental) return null;
  if (appointment.planId) {
    const fromCompany = companyPlans.value.find((plan) => plan.id === appointment.planId);
    if (fromCompany) return fromCompany;
  }
  return students.value.find(student => student.id === appointment.studentId)?.plan || null;
};

const appointmentCardTitle = (appointment) => {
  const plan = planForAppointment(appointment);
  if (!plan?.title) return appointment.studentName;
  return `${appointment.studentName} · ${plan.title}`;
};

const appointmentCardClass = (appointment) => {
  if (appointment.experimental) return 'border-amber-500 bg-amber-50 text-amber-900';
  if (!planForAppointment(appointment)) return 'border-gray-300 bg-gray-50 text-gray-800';
  return 'text-gray-900';
};

const appointmentCardStyle = (appointment) => {
  const plan = planForAppointment(appointment);
  if (!plan) return undefined;
  return planCardStyle(colorForPlan(plan, companyPlans.value));
};

// Week days calculation
const weekDays = computed(() => {
  const days = [];
  const dayOfWeek = currentDate.value.getDay();
  const firstDay = new Date(currentDate.value);
  firstDay.setDate(currentDate.value.getDate() - dayOfWeek);
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const shortDayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  
  // Map day names based on locale
  const localeDayNames = {
    'pt': ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
    'en': ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    'es': ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    'fr': ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
  };
  
  const localeShortDayNames = {
    'pt': ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    'en': ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    'es': ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    'fr': ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
  };
  
  const dayNamesList = localeDayNames[locale.value] || localeDayNames['pt'];
  const shortDayNamesList = localeShortDayNames[locale.value] || localeShortDayNames['pt'];
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(firstDay);
    date.setDate(firstDay.getDate() + i);
    const isToday = isSameDay(date, today);
    
    // Get appointments for this day
    const dayAppointments = appointments.value.filter(appointment => {
      const appointmentDate = typeof appointment.date === 'string' 
        ? parseISO(appointment.date) 
        : new Date(appointment.date);
      
      return isSameDay(appointmentDate, date);
    });
    
    // Sort appointments by time
    dayAppointments.sort((a, b) => {
      const timeA = a.time || '';
      const timeB = b.time || '';
      return timeA.localeCompare(timeB);
    });
    
    days.push({
      date: formatDateYYYYMMDD(date),
      dayNumber: date.getDate(),
      dayName: shortDayNamesList[i],
      fullDayName: dayNamesList[i],
      isToday,
      appointments: dayAppointments,
      stackedGroups: groupAppointmentsByTimeSlot(dayAppointments)
    });
  }
  
  return days;
});

// Get date-fns locale based on i18n locale
const dateFnsLocale = computed(() => {
  const localeMap = {
    'pt': ptBR,
    'en': enUS,
    'es': esLocale,
    'fr': frLocale
  };
  return localeMap[locale.value] || ptBR;
});

// Formatted date range for the week
const dateFromScheduleKey = (value) => {
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  return createNormalizedDate(year, month, day);
};

const formattedWeekRange = computed(() => {
  if (weekDays.value.length === 0) return '';
  
  const firstDay = dateFromScheduleKey(weekDays.value[0].date);
  const lastDay = dateFromScheduleKey(weekDays.value[6].date);
  
  // If same month
  if (firstDay.getMonth() === lastDay.getMonth()) {
    return `${format(firstDay, 'd')} - ${format(lastDay, 'd')} ${t('common.of')} ${format(firstDay, 'MMMM yyyy', { locale: dateFnsLocale.value })}`;
  }
  
  // If different months
  return `${format(firstDay, 'd MMM', { locale: dateFnsLocale.value })} - ${format(lastDay, 'd MMM yyyy', { locale: dateFnsLocale.value })}`;
});

// Navigate to previous week
const previousWeek = () => {
  const newDate = new Date(currentDate.value);
  newDate.setDate(newDate.getDate() - 7);
  currentDate.value = newDate;
  fetchAppointments();
};

// Navigate to next week
const nextWeek = () => {
  const newDate = new Date(currentDate.value);
  newDate.setDate(newDate.getDate() + 7);
  currentDate.value = newDate;
  fetchAppointments();
};

// Navigate to today
const today = () => {
  currentDate.value = new Date();
  fetchAppointments();
};

const mobileDay = computed(() => {
  const key = formatDateYYYYMMDD(currentDate.value);
  return weekDays.value.find(day => day.date === key) || null;
});

const mobileDayTitle = computed(() => {
  if (!mobileDay.value) return '';
  return format(dateFromScheduleKey(mobileDay.value.date), 'PPPP', { locale: dateFnsLocale.value });
});

const shiftMobileDay = (delta) => {
  const next = new Date(currentDate.value);
  const previousWeekStart = new Date(currentDate.value);
  previousWeekStart.setDate(previousWeekStart.getDate() - previousWeekStart.getDay());
  next.setDate(next.getDate() + delta);
  const nextWeekStart = new Date(next);
  nextWeekStart.setDate(nextWeekStart.getDate() - nextWeekStart.getDay());
  currentDate.value = next;
  if (formatDateYYYYMMDD(previousWeekStart) !== formatDateYYYYMMDD(nextWeekStart)) {
    fetchAppointments();
  }
};

const openMobileSchedule = () => {
  const date = mobileDay.value?.date || formatDateYYYYMMDD(currentDate.value);
  selectedDateForSchedule.value = date;
  selectedDate.value = String(date).slice(0, 10);
  showScheduleModal.value = true;
};

// Format time range (e.g., "07:00 - 07:59")
const formatTimeRange = (timeString, durationMinutes) => {
  if (!timeString) {
    return '--:-- - --:--';
  }
  
  try {
    let startTime;
    if (typeof timeString === 'string') {
      if (/^\d{1,2}:\d{2}$/.test(timeString)) {
        const [hours, minutes] = timeString.split(':').map(Number);
        startTime = new Date();
        startTime.setHours(hours, minutes, 0, 0);
      } else {
        startTime = parseISO(timeString);
      }
    } else if (timeString instanceof Date) {
      startTime = timeString;
    } else {
      startTime = new Date(timeString);
    }

    if (isNaN(startTime.getTime())) {
      console.warn('Invalid startTimeStr for formatTimeRange:', timeString);
      return 'Horário inválido';
    }

    const endTime = add(startTime, { minutes: durationMinutes || 60 });
    const localeMap = {
      'pt': 'pt-BR',
      'en': 'en-US',
      'es': 'es-ES',
      'fr': 'fr-FR'
    };
    const currentLocale = localeMap[locale.value] || 'pt-BR';

    return `${format(startTime, 'HH:mm', { locale: dateFnsLocale.value })} - ${format(endTime, 'HH:mm', { locale: dateFnsLocale.value })}`;
  } catch (error) {
    console.error('Error formatting time range:', error, timeString);
    return 'Erro de horário';
  }
};

const selectedStudentRecord = computed(() =>
  students.value.find((item) => item.id === selectedStudent.value) || null
);

const selectedStudentOnDemandPlans = computed(() =>
  getStudentOnDemandPlans(selectedStudentRecord.value)
);

const selectedStudentMonthlyPlan = computed(() =>
  getStudentMonthlyPlan(selectedStudentRecord.value)
);

const selectedStudentNeedsPlanPicker = computed(() =>
  !isExperimental.value && selectedStudentOnDemandPlans.value.length > 0
);

const selectedClassPlan = computed(() =>
  companyPlans.value.find((plan) => plan.id === selectedClassPlanId.value) || null
);

// True when the class being scheduled is on-demand (forces once)
const selectedStudentIsOnDemand = computed(() => {
  if (isOnDemandPlan(selectedClassPlan.value)) return true;
  const student = selectedStudentRecord.value;
  if (!student) return false;
  return studentHasOnDemandPlan(student) && !getStudentMonthlyPlan(student);
});

const isPastScheduleDate = computed(() => {
  if (!selectedDate.value) return false;
  const [year, month, day] = String(selectedDate.value).split('-').map(Number);
  if (!year || !month || !day) return false;
  return startOfDay(createNormalizedDate(year, month, day)) < startOfDay(new Date());
});

watch(selectedStudent, (studentId) => {
  const student = students.value.find((item) => item.id === studentId);
  if (!student) {
    selectedClassPlanId.value = '';
    return;
  }
  const onDemand = getStudentOnDemandPlans(student);
  const monthly = getStudentMonthlyPlan(student);
  if (onDemand.length === 1 && !monthly) {
    selectedClassPlanId.value = onDemand[0].id;
  } else if (onDemand.length === 1 && monthly) {
    selectedClassPlanId.value = onDemand[0].id;
  } else if (onDemand.length > 1) {
    selectedClassPlanId.value = onDemand[0]?.id || '';
  } else if (monthly) {
    selectedClassPlanId.value = monthly.id;
  } else {
    selectedClassPlanId.value = student.planId || '';
  }
});

const fetchStudents = async () => {
  try {
    const [fetchedStudents, plans, enrollments] = await Promise.all([
      authStore.getUsersByCompany('student'),
      authStore.getPlans(),
      studentPlansStore.fetchActiveByCompany().catch(() => [])
    ]);
    companyPlans.value = plans;
    const plansById = Object.fromEntries(plans.map(plan => [plan.id, plan]));
    const enrollmentsByStudent = {};
    for (const enrollment of enrollments) {
      if (!enrollmentsByStudent[enrollment.studentId]) {
        enrollmentsByStudent[enrollment.studentId] = [];
      }
      enrollmentsByStudent[enrollment.studentId].push(enrollment);
    }
    students.value = fetchedStudents
      .filter(s => s.isActive !== false)
      .map((student) =>
        enrichStudentWithPlans(student, enrollmentsByStudent[student.id] || [], plansById)
      )
      .sort((a, b) => {
        const nameA = (a.name || a.displayName || '').toLowerCase();
        const nameB = (b.name || b.displayName || '').toLowerCase();
        return nameA.localeCompare(nameB);
      });
  } catch (error) {
    console.error('Error fetching students:', error);
    students.value = [];
  }
};

// Fetch professors
const fetchProfessors = async () => {
  try {
    const fetchedProfessors = await authStore.getUsersByCompany('professor');
    professors.value = fetchedProfessors.filter(p => p.isActive !== false).sort((a, b) => {
      const nameA = (a.name || a.displayName || '').toLowerCase();
      const nameB = (b.name || b.displayName || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
  } catch (error) {
    console.error('Error fetching professors:', error);
    professors.value = [];
  }
};

// Fetch appointments for the current week
const fetchAppointments = async () => {
  try {
    loading.value = true;
    
    if (!authStore.companyId) {
      console.error('No company ID found');
      return;
    }
    
    // Get first and last day of the week
    const dayOfWeek = currentDate.value.getDay();
    const firstDay = new Date(currentDate.value);
    firstDay.setDate(currentDate.value.getDate() - dayOfWeek);
    
    const lastDay = new Date(firstDay);
    lastDay.setDate(firstDay.getDate() + 6);
    
    // Fetch appointments for the current week
    const fetchedAppointments = await scheduleStore.fetchCompanySchedule(
      authStore.companyId,
      firstDay,
      lastDay,
      selectedStudentId.value || null,
      null
    );
    
    // Also fetch scheduled classes to get attendance status
    const { collection, query, where, getDocs } = await import('firebase/firestore');
    const { db } = await import('../../firebase/config');
    
    let classesQuery;
    if (selectedStudentId.value) {
      classesQuery = query(
        collection(db, 'scheduledClasses'),
        where('studentId', '==', selectedStudentId.value)
      );
    } else {
      classesQuery = query(collection(db, 'scheduledClasses'));
    }
    
    const classesSnapshot = await getDocs(classesQuery);
    const scheduledClassesList = classesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    scheduledClasses.value = scheduledClassesList;

    // Merge attendance status
    appointments.value = fetchedAppointments.map(appointment => {
      const classItem = scheduledClassesList.find(item => item.id === appointment.id);
      return {
        ...appointment,
        present: classItem?.present ?? appointment.present ?? null,
        retroactive: classItem?.retroactive || appointment.retroactive || false
      };
    });
    
  } catch (error) {
    console.error('Error fetching appointments:', error);
  } finally {
    loading.value = false;
  }
};

// Toggle dropdown
const toggleDropdown = async (appointmentId) => {
  if (openDropdownId.value === appointmentId) {
    openDropdownId.value = null;
  } else {
    openDropdownId.value = appointmentId;
    await nextTick();
    const cardElement = document.querySelector(`[data-appointment-id="${appointmentId}"]`);
    const menu = document.querySelector('[data-dropdown-menu]');
    if (cardElement && menu) {
      dropdownStyle.value = dropdownStyleForAnchor(cardElement.getBoundingClientRect(), menu.offsetHeight);
    }
  }
};

// Close dropdown
const closeDropdown = () => {
  openDropdownId.value = null;
};

// Register presence
const registerPresence = (appointment) => {
  selectedAppointment.value = appointment;
  closeDropdown();
  showAttendanceModal.value = true;
};

// Close attendance modal
const closeAttendanceModal = () => {
  showAttendanceModal.value = false;
};

// Mark attendance
const markAttendance = async (present) => {
  if (!selectedAppointment.value) return;
  
  try {
    loading.value = true;
    
    const classId = selectedAppointment.value.classId || selectedAppointment.value.id;
    
    await updateDoc(doc(db, 'scheduledClasses', classId), {
      present: present
    });
    
    const classItem = scheduledClasses.value.find(item => item.id === classId) || selectedAppointment.value;
    
    let localDate;
    if (classItem.date instanceof Date) {
      localDate = classItem.date;
    } else if (typeof classItem.date === 'string') {
      localDate = parseISO(classItem.date);
    } else {
      localDate = firebaseTimestampToLocalDate(classItem.date);
    }
    
    const normalizedDate = new Date(localDate);
    normalizedDate.setHours(12, 0, 0, 0);
    
    const dateStr = formatDateYYYYMMDD(normalizedDate);
    const studentId = classItem.studentId || selectedAppointment.value.studentId;
    const professorId = classItem.professorId || selectedAppointment.value.professorId;
    const isExperimentalClass = classItem.experimental || selectedAppointment.value.experimental;
    
    const attendanceId = `${studentId}_${professorId}_${dateStr}`;
    
    const attendanceRef = doc(db, 'attendanceRecords', attendanceId);
    const attendanceDoc = await getDoc(attendanceRef);
    
    if (present) {
      let studentName;
      let studentPlanId = null;
      if (isExperimentalClass) {
        studentName = classItem.experimentalStudentName || selectedAppointment.value.experimentalStudentName || 'Experimental';
      } else {
        const studentDoc = await getDoc(doc(db, 'users', studentId));
        const studentData = studentDoc.exists() ? studentDoc.data() : {};
        studentName = studentData.name || 'Unknown';
        studentPlanId = classItem.planId
          || selectedAppointment.value?.planId
          || studentData.planId
          || null;
      }
      
      const attendanceData = {
        professorId,
        studentId,
        studentName,
        studentPlanId,
        date: dateToFirebaseTimestamp(normalizedDate),
        present: true,
        companyId: authStore.companyId || undefined,
        experimental: isExperimentalClass || false,
        updatedAt: Timestamp.now()
      };
      
      if (isExperimentalClass) {
        attendanceData.experimentalPrice = classItem.experimentalPrice || selectedAppointment.value.experimentalPrice || 0;
        attendanceData.experimentalStudentName = studentName;
      }
      
      if (attendanceDoc.exists()) {
        await updateDoc(attendanceRef, {
          present: true,
          updatedAt: Timestamp.now()
        });
      } else {
        attendanceData.createdAt = Timestamp.now();
        await setDoc(attendanceRef, attendanceData);
      }
    } else if (present === false) {
      if (attendanceDoc.exists()) {
        await updateDoc(attendanceRef, {
          present: false,
          updatedAt: Timestamp.now()
        });
      }
    }
    
    const appointmentIndex = appointments.value.findIndex(a => a.id === selectedAppointment.value.id);
    if (appointmentIndex !== -1) {
      appointments.value[appointmentIndex] = {
        ...appointments.value[appointmentIndex],
        present: present
      };
    }
    
    closeAttendanceModal();
    
    window.showSuccessToast?.(t('professor.attendanceRegistered') || 'Attendance registered successfully');
    
  } catch (error) {
    console.error('Error marking attendance:', error);
    window.showErrorToast?.(t('professor.errorRegisteringAttendance') || 'Error registering attendance');
  } finally {
    loading.value = false;
  }
};

const openReschedule = (appointment) => {
  selectedAppointment.value = appointment;
  closeDropdown();
  showRescheduleModal.value = true;
};

const closeRescheduleModal = () => {
  showRescheduleModal.value = false;
};

const submitReschedule = async ({ date, startTime: nextTime }) => {
  if (!selectedAppointment.value) return;

  try {
    isRescheduling.value = true;
    await scheduleStore.rescheduleClass(selectedAppointment.value, {
      date,
      startTime: nextTime
    });
    window.showSuccessToast?.(t('professor.classRescheduled'));
    closeRescheduleModal();
    await fetchAppointments();
  } catch (error) {
    console.error('Error rescheduling class:', error);
    if (error.code === 'class-already-exists') {
      window.showErrorToast?.(t('professor.classAlreadyAtTime'));
    } else {
      window.showErrorToast?.(t('professor.errorReschedulingClass'));
    }
  } finally {
    isRescheduling.value = false;
  }
};

const openEvolution = (appointment) => {
  closeDropdown();
  if (!appointment?.studentId || appointment.experimental) return;
  if (String(appointment.studentId).startsWith('experimental_')) return;
  const { date } = appointmentScheduleSlot(appointment);
  router.push({
    path: '/admin/evolution',
    query: {
      studentId: appointment.studentId,
      ...(appointment.professorId ? { professorId: appointment.professorId } : {}),
      ...(date ? { date } : {})
    }
  });
};

const appointmentToDelete = ref(null);
const deletingAppointment = ref(false);

const deleteAppointment = (appointment) => {
  closeDropdown();
  appointmentToDelete.value = appointment;
};

const confirmDeleteAppointment = async () => {
  const appointment = appointmentToDelete.value;
  if (!appointment || deletingAppointment.value) return;

  try {
    deletingAppointment.value = true;
    const classId = appointment.classId || appointment.id;
    await paymentsStore.removeExperimentalClassPayments(classId);
    await deleteDoc(doc(db, 'scheduledClasses', classId));

    appointments.value = appointments.value.filter(a => a.id !== appointment.id);
    appointmentToDelete.value = null;
    window.showSuccessToast?.(t('professor.classDeleted') || 'Class deleted successfully');
  } catch (error) {
    console.error('Error deleting appointment:', error);
    window.showErrorToast?.(t('professor.errorDeletingClass') || 'Error deleting class');
  } finally {
    deletingAppointment.value = false;
  }
};

// Close dropdown when clicking outside
const handleClickOutside = (event) => {
  if (openDropdownId.value !== null) {
    const dropdownMenu = document.querySelector('[data-dropdown-menu]');
    const appointmentCard = document.querySelector(`[data-appointment-id="${openDropdownId.value}"]`);
    if (
      dropdownMenu && !dropdownMenu.contains(event.target) &&
      appointmentCard && !appointmentCard.contains(event.target)
    ) {
      closeDropdown();
    }
  }
};

// Handle empty space click to open schedule modal
const onDayCellClick = (day, index, event) => {
  if (isDayCollapsed(index)) {
    toggleDayColumn(index);
    return;
  }
  handleEmptySpaceClick(day.date, event);
};

const handleEmptySpaceClick = (dateString, event) => {
  // Only trigger if clicking on the day cell itself, not on appointments
  const isAppointmentClick = event.target.closest('[data-schedule-item]');
  if (!isAppointmentClick) {
    selectedDateForSchedule.value = dateString;
    // Parse the date string and set it as the selected date
    selectedDate.value = String(dateString).slice(0, 10);
    showScheduleModal.value = true;
  }
};

// Close schedule modal
const closeScheduleModal = () => {
  showScheduleModal.value = false;
  selectedStudent.value = '';
  selectedClassPlanId.value = '';
  selectedProfessor.value = '';
  selectedDate.value = formatDateYYYYMMDD(new Date());
  startTime.value = '';
  duration.value = 60;
  schedulePeriod.value = 'once';
  isExperimental.value = false;
  experimentalStudentName.value = '';
  experimentalPrice.value = null;
};

// Generate schedule dates based on period
const generateScheduleDates = (startDate, period) => {
  const dates = [];
  const [year, month, day] = startDate.split('-').map(Number);
  const baseDate = createNormalizedDate(year, month, day);
  const dayOfWeek = baseDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
  
  // Get today's date (normalized to start of day for comparison)
  const today = startOfDay(new Date());
  
  if (period === 'once') {
    dates.push(baseDate);
  } else if (period === 'weekly') {
    // Every week for the next 52 weeks (1 year) - only future dates
    for (let i = 0; i < 52; i++) {
      const weekDate = addWeeks(baseDate, i);
      const normalizedWeekDate = startOfDay(weekDate);
      // Only add if it's today or in the future
      if (isToday(normalizedWeekDate) || isAfter(normalizedWeekDate, today)) {
        dates.push(weekDate);
      }
    }
  } else if (period === 'monthly') {
    // Every week for the entire month - only future dates
    const monthStart = startOfMonth(baseDate);
    const monthEnd = endOfMonth(baseDate);
    let currentDate = new Date(monthStart);
    
    while (currentDate <= monthEnd) {
      if (currentDate.getDay() === dayOfWeek) {
        const normalizedCurrentDate = startOfDay(currentDate);
        if (isToday(normalizedCurrentDate) || isAfter(normalizedCurrentDate, today)) {
          dates.push(new Date(currentDate));
        }
      }
      currentDate = addDays(currentDate, 1);
    }
  } else if (period === 'yearly') {
    // Every week for the entire year - only future dates
    const yearStart = startOfYear(baseDate);
    const yearEnd = endOfYear(baseDate);
    let currentDate = new Date(yearStart);
    
    while (currentDate <= yearEnd) {
      if (currentDate.getDay() === dayOfWeek) {
        const normalizedCurrentDate = startOfDay(currentDate);
        if (isToday(normalizedCurrentDate) || isAfter(normalizedCurrentDate, today)) {
          dates.push(new Date(currentDate));
        }
      }
      currentDate = addDays(currentDate, 1);
    }
  }
  
  return dates;
};

// Schedule a new class
const scheduleClass = async () => {
  try {
    isSubmitting.value = true;
    
    const [hours, minutes] = startTime.value.split(':').map(Number);
    
    const classUsesOnDemandPlan = isOnDemandPlan(selectedClassPlan.value) || selectedStudentIsOnDemand.value;
    const period = (isExperimental.value || classUsesOnDemandPlan || isPastScheduleDate.value) ? 'once' : schedulePeriod.value;
    const dates = generateScheduleDates(selectedDate.value, period);
    
    if (dates.length === 0) {
      window.showErrorToast?.(t('professor.noDatesGenerated') || 'No dates could be generated. Please try again.');
      return;
    }

    if (!isExperimental.value && selectedStudentNeedsPlanPicker.value && !selectedClassPlanId.value) {
      window.showErrorToast?.(t('admin.selectAtLeastOnePlan'));
      return;
    }

    const resolvedPlanId = !isExperimental.value
      ? (selectedClassPlanId.value
        || selectedStudentMonthlyPlan.value?.id
        || selectedStudentRecord.value?.planId
        || null)
      : null;
    
    let createdCount = 0;
    let skippedCount = 0;
    
    for (const date of dates) {
      const classDate = new Date(date);
      classDate.setHours(hours, minutes, 0, 0);
      
      if (!isExperimental.value) {
        const existingQuery = query(
          collection(db, 'scheduledClasses'),
          where('professorId', '==', selectedProfessor.value),
          where('studentId', '==', selectedStudent.value)
        );
        
        const existingSnapshot = await getDocs(existingQuery);
        const classDateNormalized = createNormalizedDate(
          classDate.getFullYear(),
          classDate.getMonth() + 1,
          classDate.getDate()
        );
        
        let alreadyExists = false;
        for (const docSnapshot of existingSnapshot.docs) {
          const existingData = docSnapshot.data();
          const existingDate = firebaseTimestampToLocalDate(existingData.date);
          const existingDateNormalized = createNormalizedDate(
            existingDate.getFullYear(),
            existingDate.getMonth() + 1,
            existingDate.getDate()
          );
          
          if (
            dateUtilsIsSameDay(existingDateNormalized, classDateNormalized) &&
            existingData.startTime === startTime.value
          ) {
            alreadyExists = true;
            break;
          }
        }
        
        if (alreadyExists) {
          skippedCount++;
          continue;
        }
      }
      
      const retroactive = startOfDay(classDate) < startOfDay(new Date());
      const classData = {
        professorId: selectedProfessor.value,
        date: dateToFirebaseTimestamp(classDate),
        startTime: startTime.value,
        duration: Number(duration.value),
        present: retroactive ? true : null,
        createdAt: Timestamp.now()
      };
      if (retroactive) classData.retroactive = true;
      if (resolvedPlanId) classData.planId = resolvedPlanId;
      
      if (isExperimental.value) {
        classData.experimental = true;
        classData.experimentalStudentName = experimentalStudentName.value;
        classData.experimentalPrice = Number(experimentalPrice.value);
        classData.studentId = `experimental_${Date.now()}`;
      } else {
        classData.studentId = selectedStudent.value;
      }
      
      const classRef = await addDoc(collection(db, 'scheduledClasses'), classData);

      if (isExperimental.value && Number(classData.experimentalPrice) > 0) {
        try {
          await paymentsStore.recordExperimentalClassPayment({
            classId: classRef.id,
            studentId: classData.studentId,
            studentName: classData.experimentalStudentName,
            professorId: classData.professorId,
            price: classData.experimentalPrice,
            classDate
          });
        } catch (paymentError) {
          await deleteDoc(classRef);
          throw paymentError;
        }
      }
      
      createdCount++;
    }
    
    // Show success message
    if (createdCount > 0) {
      const message = t('professor.datesAddedSuccess') || 'Dates added successfully.';
      window.showSuccessToast?.(message);
      
      // Show warning if some dates were skipped
      if (skippedCount > 0) {
        const skippedMessage = t('professor.someDatesSkipped', { count: skippedCount }) || 
                              `${skippedCount} date(s) skipped (already exist).`;
        window.showWarningToast?.(skippedMessage);
      }
    } else {
      const message = t('professor.classAlreadyAtTime');
      window.showWarningToast?.(message);
    }
    
    // Reset form and close modal
    closeScheduleModal();
    await fetchAppointments();
    
  } catch (err) {
    console.error('Error scheduling class:', err);
    window.showErrorToast?.(t('professor.errorSchedulingClass') || 'Error scheduling class');
  } finally {
    isSubmitting.value = false;
  }
};

// Initialize
onMounted(async () => {
  if (!authStore.isAdmin && !authStore.isReception) {
    router.push('/');
    return;
  }
  
  document.addEventListener('click', handleClickOutside);
  
  await fetchStudents();
  await fetchProfessors();
  await fetchAppointments();
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>
