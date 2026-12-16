<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow">
      <div class="max-w-7xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8">
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">{{ $t('admin.studentsManagement') }}</h1>
      </div>
    </header>
    
    <main class="max-w-7xl mx-auto py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
      <!-- Breadcrumb -->
      <div class="mb-4">
        <Breadcrumb :items="breadcrumbItems" />
      </div>
      
      <!-- Company Info -->
      <div class="bg-white shadow overflow-hidden sm:rounded-lg mb-4 sm:mb-6">
        <div class="px-4 py-4 sm:px-6 sm:py-5">
          <h3 class="text-base sm:text-lg leading-6 font-medium text-gray-900">
            {{ $t('admin.companyDetails') }}
          </h3>
          <p class="mt-1 max-w-2xl text-sm text-gray-500">
            {{ $t('admin.companyInfo') }}
          </p>
        </div>
        <div class="border-t border-gray-200">
          <dl>
            <div class="bg-gray-50 px-4 py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium text-gray-500">
                {{ $t('admin.companyName') }}
              </dt>
              <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                {{ companyName }}
              </dd>
            </div>
            <div class="bg-white px-4 py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt class="text-sm font-medium text-gray-500">
                {{ $t('admin.totalStudentsCount') }}
              </dt>
              <dd class="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                {{ activeStudents.length }}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      
      <!-- Students List -->
      <div class="bg-white shadow overflow-hidden sm:rounded-md">
        <div class="px-4 py-4 sm:px-6 sm:py-5">
          <div class="mb-4">
            <h3 class="text-base sm:text-lg leading-6 font-medium text-gray-900">
              {{ $t('admin.studentList') }}
            </h3>
            <p class="mt-1 max-w-2xl text-sm text-gray-500">
              {{ $t('admin.studentsAssociated') }}
            </p>
          </div>
          <!-- Search Input -->
          <div class="w-full sm:w-80">
            <label for="search-students" class="sr-only">{{ $t('admin.searchStudents') }}</label>
            <div class="relative rounded-md shadow-sm">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg class="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                id="search-students"
                v-model="searchQuery"
                class="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                :placeholder="$t('admin.searchStudentsPlaceholder')"
              />
              <button
                v-if="searchQuery"
                @click="searchQuery = ''"
                class="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                <svg class="h-5 w-5 text-gray-400 hover:text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          <!-- Active / Inactive Filter -->
          <div class="mt-4 flex gap-2">
            <button
              @click="statusFilter = 'active'"
              :class="[
                'px-4 py-2 rounded-full text-sm font-medium',
                statusFilter === 'active'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              ]"
            >
              {{ $t('admin.activeStudents') }} ({{ activeStudents.length }})
            </button>
            <button
              @click="statusFilter = 'inactive'"
              :class="[
                'px-4 py-2 rounded-full text-sm font-medium',
                statusFilter === 'inactive'
                  ? 'bg-gray-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              ]"
            >
              {{ $t('admin.inactiveStudents') }} ({{ inactiveStudents.length }})
            </button>
          </div>
        </div>
        
        <div v-if="loading" class="text-center py-8 sm:py-10">
          <svg class="animate-spin h-8 w-8 sm:h-10 sm:w-10 mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p class="mt-2 text-sm text-gray-500">{{ $t('admin.loadingStudents') }}</p>
        </div>
        
        <div v-else-if="studentsList.length === 0" class="text-center py-8 sm:py-10">
          <svg class="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p class="mt-2 text-sm text-gray-500">{{ $t('admin.noStudentsYet') }}</p>
        </div>
        
        <div v-else-if="filteredAndSortedStudents.length === 0" class="text-center py-8 sm:py-10">
          <svg class="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p class="mt-2 text-sm text-gray-500">{{ $t('admin.noStudentsFound', { query: debouncedSearchQuery }) }}</p>
        </div>
        
        <ul v-else role="list" class="divide-y divide-gray-200">
          <li v-for="student in filteredAndSortedStudents" :key="student.id" class="px-4 py-4 sm:px-6 hover:bg-gray-50">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div class="min-w-0 flex-1 cursor-pointer" @click="openPaymentHistory(student)">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gray-200 flex items-center justify-center">
                    <svg class="h-6 w-6 sm:h-8 sm:w-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div class="ml-3 sm:ml-4">
                    <h4 class="text-base sm:text-lg font-medium hover:text-indigo-600 transition-colors" :class="student.isActive === false ? 'text-gray-400' : 'text-gray-900'">
                      {{ student.name }}
                      <span v-if="student.isActive === false" class="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-500">{{ $t('admin.inactive') }}</span>
                    </h4>
                    <p class="text-sm text-gray-500">{{ student.email }}</p>
                    <p v-if="student.phone" class="text-sm text-gray-500">{{ student.phone }}</p>
                    <div class="flex flex-wrap items-center gap-2 mt-1">
                      <span
                        v-if="studentPlanSummary(student).monthlyTitle"
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                      >
                        {{ $t('admin.monthlyPlanShort') }}: {{ studentPlanSummary(student).monthlyTitle }}
                      </span>
                      <span
                        v-for="title in studentPlanSummary(student).onDemandTitles"
                        :key="`${student.id}-${title}`"
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800"
                      >
                        {{ $t('admin.onDemand') }}: {{ title }}
                      </span>
                      <span
                        v-if="!studentPlanSummary(student).monthlyTitle && !studentPlanSummary(student).onDemandTitles.length"
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                      >
                        {{ $t('admin.noPlan') }}
                      </span>
                      <span
                        v-if="studentNeedsProfessor(student)"
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                        :class="{
                          'bg-blue-100 text-blue-800': student.professorId && student.professorId !== ROTATION_VALUE,
                          'bg-amber-100 text-amber-800': student.professorId === ROTATION_VALUE,
                          'bg-gray-100 text-gray-800': !student.professorId
                        }"
                      >
                        {{ $t('admin.professor') }}: {{ student.professorId === ROTATION_VALUE ? $t('admin.studentRotation') : (professorsList.find(p => p.id === student.professorId)?.name || $t('admin.professorNotAssigned')) }}
                      </span>
                      <span
                        v-else-if="studentHasOnlyOnDemand(student)"
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800"
                      >
                        {{ $t('admin.professorChosenPerClass') }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="flex flex-col sm:flex-row gap-2">
                <template v-if="student.isActive !== false">
                  <button 
                    @click="openEditStudentModal(student)"
                    class="w-full sm:w-auto inline-flex items-center justify-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    {{ $t('common.edit') }}
                  </button>
                  <button 
                    v-if="!authStore.isReception"
                    @click="confirmDeleteStudent(student)"
                    class="w-full sm:w-auto inline-flex items-center justify-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 cursor-pointer"
                  >
                    {{ $t('admin.deactivate') }}
                  </button>
                </template>
                <template v-else>
                  <button 
                    @click="openEditStudentModal(student)"
                    class="w-full sm:w-auto inline-flex items-center justify-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    {{ $t('common.edit') }}
                  </button>
                  <button 
                    @click="confirmReactivateStudent(student)"
                    class="w-full sm:w-auto inline-flex items-center justify-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-green-700 bg-green-100 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 cursor-pointer"
                  >
                    {{ $t('admin.reactivate') }}
                  </button>
                </template>
              </div>
            </div>
          </li>
        </ul>
        <AddListButton @click="openAddStudentModal">{{ $t('admin.addStudent') }}</AddListButton>
      </div>
    </main>
    
    <!-- Add Student Modal -->
    <div v-if="showAddStudentModal" class="fixed z-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div class="fixed inset-0 transition-opacity" aria-hidden="true" @click="closeAddStudentModal"></div>

        <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div class="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);">
          <div class="sm:flex sm:items-start">
            <div class="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-indigo-100 sm:mx-0 sm:h-10 sm:w-10">
              <svg class="h-6 w-6 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <div class="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
              <h3 class="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                Adicionar Novo Aluno
              </h3>
              <div class="mt-2">
                <p class="text-sm text-gray-500">
                  Preencha os detalhes para adicionar um novo aluno à sua empresa.
                </p>
              </div>
            </div>
          </div>
          
          <form @submit.prevent="registerStudent" class="mt-5">
            <div v-if="error" class="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {{ error }}
            </div>
            
            <!-- Missing Professors Warning -->
            <div v-if="missingProfessors" class="mb-4 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded flex items-start">
              <svg class="flex-shrink-0 h-5 w-5 text-yellow-400 mt-0.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
              </svg>
              <div class="ml-3">
                <h3 class="text-sm font-medium">Nenhum professor cadastrado</h3>
                <div class="mt-2 text-sm">
                  <p>Você precisa cadastrar pelo menos um professor antes de adicionar um aluno.</p>
                  <router-link 
                    v-if="authStore.isAdmin"
                    to="/admin/professors" 
                    class="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                  >
                    Ir para Cadastro de Professores
                  </router-link>
                </div>
              </div>
            </div>
            
            <!-- Missing Plans Warning -->
            <div v-if="missingPlans" class="mb-4 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded flex items-start">
              <svg class="flex-shrink-0 h-5 w-5 text-yellow-400 mt-0.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
              </svg>
              <div class="ml-3">
                <h3 class="text-sm font-medium">Nenhum plano cadastrado</h3>
                <div class="mt-2 text-sm">
                  <p>Você precisa cadastrar pelo menos um plano antes de adicionar um aluno.</p>
                  <router-link 
                    v-if="authStore.isAdmin"
                    to="/admin/plans" 
                    class="mt-2 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                  >
                    Ir para Cadastro de Planos
                  </router-link>
                </div>
              </div>
            </div>
            
            <div class="mb-4">
              <label for="name" class="block text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
              <input 
                type="text" 
                id="name" 
                v-model="newStudent.name" 
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="João Silva"
              />
            </div>
            
            <div class="mb-4">
              <label for="email" class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input 
                type="email" 
                id="email" 
                v-model="newStudent.email" 
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="exemplo@email.com"
              />
            </div>
            
            <div class="mb-4">
              <label for="phone" class="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
              <input 
                type="tel" 
                id="phone" 
                v-model="newStudent.phone" 
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="(00) 00000-0000"
              />
            </div>

            <div class="mb-4">
              <label for="monthlyPlanId" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.monthlyPlanLabel') }}</label>
              <select
                id="monthlyPlanId"
                data-testid="monthly-plan-select"
                v-model="newStudent.monthlyPlanId"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{{ $t('admin.noMonthlyPlan') }}</option>
                <option v-for="plan in monthlyPlansList" :key="plan.id" :value="plan.id">
                  {{ planOptionLabel(plan) }}
                </option>
              </select>
            </div>

            <div class="mb-4">
              <p class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.onDemandPlansLabel') }}</p>
              <p class="mb-2 text-xs text-gray-500">{{ $t('admin.onDemandPlansHint') }}</p>
              <div data-testid="on-demand-plans" class="max-h-40 space-y-2 overflow-y-auto rounded-md border border-gray-200 p-3">
                <label
                  v-for="plan in onDemandPlansList"
                  :key="plan.id"
                  class="flex items-start gap-2 text-sm text-gray-700"
                >
                  <input
                    v-model="newStudent.onDemandPlanIds"
                    type="checkbox"
                    :value="plan.id"
                    class="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  >
                  <span>{{ planOptionLabel(plan) }}</span>
                </label>
                <p v-if="onDemandPlansList.length === 0" class="text-sm text-gray-500">{{ $t('admin.noOnDemandPlans') }}</p>
              </div>
            </div>

            <p v-if="!newStudent.monthlyPlanId && newStudent.onDemandPlanIds.length" class="mb-4 text-sm text-gray-500">{{ $t('admin.professorChosenPerClass') }}</p>

            <div v-if="newStudent.monthlyPlanId" class="mb-4">
              <label for="professorId" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.professor') }} *</label>
              <select
                id="professorId"
                v-model="newStudent.professorId"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="" disabled>{{ $t('admin.selectProfessorOrRotation') }}</option>
                <option :value="ROTATION_VALUE">{{ $t('admin.studentRotation') }}</option>
                <option v-for="professor in professorsList" :key="professor.id" :value="professor.id">
                  {{ professor.name }}
                </option>
              </select>
            </div>
            
            <div class="mb-4">
              <label for="password" class="block text-sm font-medium text-gray-700 mb-1">Senha</label>
              <input 
                type="password" 
                id="password" 
                v-model="newStudent.password" 
                required
                minlength="6"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
                placeholder="******"
              />
            </div>
            
            <div class="mb-4">
              <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-1">Confirmar Senha</label>
              <input 
                type="password" 
                id="confirmPassword" 
                v-model="confirmPassword" 
                required
                minlength="6"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
                placeholder="******"
              />
            </div>
            
            <div class="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
              <button 
                type="submit" 
                class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
                :disabled="isCreating || missingProfessors || missingPlans"
              >
                <span v-if="isCreating">
                  <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Criando...
                </span>
                <span v-else>Adicionar Aluno</span>
              </button>
              <button 
                type="button" 
                class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                @click="closeAddStudentModal"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
    
    <!-- Deactivate Confirmation Modal -->
    <div v-if="showDeleteConfirmModal" class="fixed z-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div class="fixed inset-0 transition-opacity" aria-hidden="true" @click="cancelDelete"></div>

        <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div class="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);">
          <div>
            <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100">
              <svg class="h-6 w-6 text-yellow-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
            <div class="mt-3 text-center sm:mt-5">
              <h3 class="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                {{ $t('admin.deactivateStudent') }}
              </h3>
              <div class="mt-2">
                <p class="text-sm text-gray-500">
                  {{ $t('admin.deactivateStudentMessage', { name: studentToDelete?.name }) }}
                </p>
              </div>
            </div>
            
            <div v-if="error" class="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {{ error }}
            </div>
          </div>
          <div class="mt-5 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-3 sm:grid-flow-row-dense">
            <button
              type="button"
              @click="deleteStudent"
              :disabled="isDeleting"
              class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-yellow-600 text-base font-medium text-white hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 sm:col-start-2 sm:text-sm"
            >
              <svg v-if="isDeleting" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {{ isDeleting ? $t('admin.deactivating') : $t('admin.deactivate') }}
            </button>
            <button
              type="button"
              @click="cancelDelete"
              class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:col-start-1 sm:text-sm"
            >
              {{ $t('common.cancel') }}
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Edit Student Modal -->
    <div v-if="showEditStudentModal" class="fixed z-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div class="fixed inset-0 transition-opacity" aria-hidden="true" @click="closeEditStudentModal"></div>

        <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div class="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);">
          <div class="sm:flex sm:items-start">
            <div class="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-indigo-100 sm:mx-0 sm:h-10 sm:w-10">
              <svg class="h-6 w-6 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </div>
            <div class="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
              <h3 class="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                Editar Aluno
              </h3>
              <div class="mt-2">
                <p class="text-sm text-gray-500">
                  Atualize os detalhes do aluno.
                </p>
              </div>
            </div>
          </div>
          
          <form @submit.prevent="updateStudent" class="mt-5">
            <div v-if="error" class="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {{ error }}
            </div>
            
            <div class="mb-4">
              <label for="edit-name" class="block text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
              <input 
                type="text" 
                id="edit-name" 
                v-model="editingStudent.name" 
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div class="mb-4">
              <label for="edit-email" class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input 
                type="email" 
                id="edit-email" 
                v-model="editingStudent.email" 
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div class="mb-4">
              <label for="edit-phone" class="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
              <input 
                type="tel" 
                id="edit-phone" 
                v-model="editingStudent.phone" 
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div class="mb-4">
              <label for="edit-monthlyPlanId" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.monthlyPlanLabel') }}</label>
              <select
                id="edit-monthlyPlanId"
                data-testid="edit-monthly-plan-select"
                v-model="editingStudent.monthlyPlanId"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">{{ $t('admin.noMonthlyPlan') }}</option>
                <option v-for="plan in monthlyPlansList" :key="plan.id" :value="plan.id">
                  {{ planOptionLabel(plan) }}
                </option>
              </select>
            </div>

            <div class="mb-4">
              <p class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.onDemandPlansLabel') }}</p>
              <p class="mb-2 text-xs text-gray-500">{{ $t('admin.onDemandPlansHint') }}</p>
              <div data-testid="edit-on-demand-plans" class="max-h-40 space-y-2 overflow-y-auto rounded-md border border-gray-200 p-3">
                <label
                  v-for="plan in onDemandPlansList"
                  :key="plan.id"
                  class="flex items-start gap-2 text-sm text-gray-700"
                >
                  <input
                    v-model="editingStudent.onDemandPlanIds"
                    type="checkbox"
                    :value="plan.id"
                    class="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  >
                  <span>{{ planOptionLabel(plan) }}</span>
                </label>
                <p v-if="onDemandPlansList.length === 0" class="text-sm text-gray-500">{{ $t('admin.noOnDemandPlans') }}</p>
              </div>
            </div>

            <p v-if="!editingStudent.monthlyPlanId && editingStudent.onDemandPlanIds.length" class="mb-4 text-sm text-gray-500">{{ $t('admin.professorChosenPerClass') }}</p>

            <div v-if="editingStudent.monthlyPlanId" class="mb-4">
              <label for="edit-professorId" class="block text-sm font-medium text-gray-700 mb-1">{{ $t('admin.professor') }} *</label>
              <select
                id="edit-professorId"
                v-model="editingStudent.professorId"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="" disabled>{{ $t('admin.selectProfessorOrRotation') }}</option>
                <option :value="ROTATION_VALUE">{{ $t('admin.studentRotation') }}</option>
                <option v-for="professor in professorsList" :key="professor.id" :value="professor.id">
                  {{ professor.name }}
                </option>
              </select>
            </div>

            <div class="mb-4 rounded-md border border-gray-200 bg-gray-50 p-3">
              <p class="text-sm text-gray-600">{{ $t('admin.passwordResetHint') }}</p>
              <button
                type="button"
                @click="sendStudentPasswordReset"
                :disabled="sendingReset || !loginEmail"
                class="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
              >
                {{ sendingReset ? $t('admin.sendingPasswordReset') : $t('admin.sendPasswordReset') }}
              </button>
              <p v-if="resetSent" class="mt-2 text-sm text-green-700">{{ $t('admin.passwordResetSent') }}</p>
            </div>
            
            <div class="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
              <button
                type="submit"
                :disabled="isUpdating"
                class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:ml-3 sm:w-auto sm:text-sm"
              >
                <svg v-if="isUpdating" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {{ isUpdating ? 'Atualizando...' : 'Atualizar' }}
              </button>
              <button
                type="button"
                @click="closeEditStudentModal"
                class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Payment History Modal -->
    <div v-if="showPaymentHistoryModal" class="fixed z-10 inset-0 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div class="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" @click="closePaymentHistory"></div>

        <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div class="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full" style="box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);">
          <!-- Header -->
          <div class="px-4 py-4 sm:px-6 sm:py-5 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h3 class="text-lg font-medium text-gray-900">{{ $t('admin.paymentHistory') }}</h3>
              <p class="mt-1 text-sm text-gray-500">{{ paymentHistoryStudent?.name }}</p>
              <p v-if="paymentHistoryOnDemand" class="mt-1 text-sm text-gray-700">
                {{ $t('admin.attendedClasses', { count: attendedClassCount }) }}
                · {{ $t('admin.amountPaid') }}: {{ currency }} {{ formatCurrency(paymentHistoryTotal) }}
              </p>
            </div>
            <button @click="closePaymentHistory" class="text-gray-400 hover:text-gray-500">
              <svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Content -->
          <div class="px-4 py-4 sm:px-6 max-h-96 overflow-y-auto">
            <!-- Loading -->
            <div v-if="loadingPayments" class="text-center py-8">
              <svg class="animate-spin h-8 w-8 mx-auto text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>

            <!-- Empty -->
            <div v-else-if="paymentHistoryList.length === 0" class="text-center py-8">
              <svg class="mx-auto h-10 w-10 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <p class="mt-2 text-sm text-gray-500">{{ $t('admin.noPaymentsFound') }}</p>
            </div>

            <!-- Payment List -->
            <ul v-else class="divide-y divide-gray-200">
              <li v-for="payment in paymentHistoryList" :key="payment.id" class="py-3 flex items-center justify-between gap-3">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-3">
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium bg-green-50 text-green-700">
                      {{ currency }} {{ formatCurrency(payment.finalAmount || payment.amount || 0) }}
                    </span>
                    <span class="text-sm text-gray-500">{{ formatDate(payment.paymentDate) }}</span>
                  </div>
                  <p v-if="payment.paymentPeriod" class="mt-1 text-xs text-gray-400">{{ payment.paymentPeriod }}</p>
                </div>
                <button
                  v-if="!authStore.isReception"
                  @click.stop="confirmDeletePayment(payment)"
                  :disabled="deletingPaymentId === payment.id"
                  class="flex-shrink-0 inline-flex items-center px-2.5 py-1.5 border border-transparent text-xs font-medium rounded text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                >
                  <svg v-if="deletingPaymentId === payment.id" class="animate-spin h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <svg v-else class="h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </li>
            </ul>
          </div>

          <!-- Footer -->
          <div class="px-4 py-3 sm:px-6 border-t border-gray-200 bg-gray-50 flex justify-end">
            <button
              @click="closePaymentHistory"
              class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {{ $t('common.close') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <ConfirmModal
      :open="showDeletePaymentConfirm"
      :title="$t('admin.confirmDeletePayment')"
      :message="$t('admin.confirmDeletePaymentMessage', { student: paymentHistoryStudent?.name, amount: `${currency} ${formatCurrency(paymentToDelete?.finalAmount || paymentToDelete?.amount || 0)}` })"
      :loading="deletingPaymentId !== null"
      @cancel="cancelDeletePayment"
      @confirm="executeDeletePayment"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../../stores/auth';
import { usePaymentsStore } from '../../stores/payments';
import { useStudentPlansStore } from '../../stores/studentPlans';
import { useCompanyCurrency } from '@/composables/useCompanyCurrency';
import { useToast } from '@/composables/useToast';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/firebase/config';
import {
  enrichStudentWithPlans,
  isOnDemandPlan,
  resolvePrimaryPlanId,
  studentHasMonthlyPlan,
  studentHasOnDemandPlan
} from '@/utils/studentPlans';
import Breadcrumb from '@/components/Breadcrumb.vue';
import AddListButton from '@/components/admin/AddListButton.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';

const { t, locale } = useI18n();
const { currency, formatCurrency, currencyLocale } = useCompanyCurrency();
const { showSuccess } = useToast();

const router = useRouter();
const authStore = useAuthStore();
const paymentsStore = usePaymentsStore();
const studentPlansStore = useStudentPlansStore();
const route = useRoute();

// Special value for students who work with rotation (multiple professors)
const ROTATION_VALUE = 'rotation';

// Add breadcrumb items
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

// UI state
const loading = ref(true);
const error = ref('');
const showAddStudentModal = ref(false);
const showEditStudentModal = ref(false);
const showDeleteConfirmModal = ref(false);
const isCreating = ref(false);
const isUpdating = ref(false);
const isDeleting = ref(false);
const studentToDelete = ref(null);
const missingProfessors = ref(false);
const missingPlans = ref(false);
const searchQuery = ref('');
const debouncedSearchQuery = ref('');
const statusFilter = ref('active');

// Data
const studentsList = ref([]);
const plansList = ref([]);

const planById = (planId) => plansList.value.find(plan => plan.id === planId);
const plansByIdMap = computed(() =>
  plansList.value.reduce((acc, plan) => {
    acc[plan.id] = plan;
    return acc;
  }, {})
);

const monthlyPlansList = computed(() => plansList.value.filter((plan) => !isOnDemandPlan(plan)));
const onDemandPlansList = computed(() => plansList.value.filter((plan) => isOnDemandPlan(plan)));

const selectedPlanIds = (monthlyPlanId, onDemandPlanIds) =>
  [monthlyPlanId, ...(onDemandPlanIds || [])].filter(Boolean);

const studentPlanSummary = (student) => {
  const monthly = student?.monthlyPlan || (!isOnDemandPlan(student?.plan) ? student?.plan : null);
  const onDemand = Array.isArray(student?.onDemandPlans) && student.onDemandPlans.length
    ? student.onDemandPlans
    : (isOnDemandPlan(student?.plan) ? [student.plan] : []);
  return {
    monthlyTitle: monthly?.title || (monthly ? planById(student?.planId)?.title : '') || '',
    onDemandTitles: onDemand.map((p) => p?.title).filter(Boolean)
  };
};

const studentNeedsProfessor = (student) => studentHasMonthlyPlan(student);
const studentHasOnlyOnDemand = (student) =>
  studentHasOnDemandPlan(student) && !studentHasMonthlyPlan(student);

const isStudentOnDemand = (student) => studentHasOnlyOnDemand(student);

const planOptionLabel = (plan) => {
  const price = `${currency.value} ${formatCurrency(Number(plan.price) || 0)}`;
  if (plan.onDemand === true) {
    return t('admin.planOptionOnDemand', { title: plan.title, price });
  }
  return t('admin.planOptionMonthly', {
    title: plan.title,
    sessions: plan.sessionsPerWeek,
    price
  });
};
const professorsList = ref([]);
const newStudent = reactive({
  name: '',
  email: '',
  phone: '',
  password: '',
  monthlyPlanId: '',
  onDemandPlanIds: [],
  professorId: ''
});
const editingStudent = reactive({
  id: '',
  name: '',
  email: '',
  phone: '',
  monthlyPlanId: '',
  onDemandPlanIds: [],
  professorId: ''
});
const confirmPassword = ref('');
const loginEmail = ref('');
const sendingReset = ref(false);
const resetSent = ref(false);

// Computed properties
const companyName = computed(() => authStore.companyName || 'Carregando...');

const activeStudents = computed(() => studentsList.value.filter(s => s.isActive !== false));
const inactiveStudents = computed(() => studentsList.value.filter(s => s.isActive === false));

// Sort students alphabetically by name
const sortedStudentsList = computed(() => {
  const base = statusFilter.value === 'active' ? activeStudents.value : inactiveStudents.value;
  return [...base].sort((a, b) => {
    const nameA = (a.name || '').toLowerCase();
    const nameB = (b.name || '').toLowerCase();
    return nameA.localeCompare(nameB);
  });
});

// Filter and sort students based on search query
const filteredAndSortedStudents = computed(() => {
  let filtered = sortedStudentsList.value;
  
  if (debouncedSearchQuery.value) {
    const query = debouncedSearchQuery.value.toLowerCase().trim();
    filtered = filtered.filter(student => {
      const name = (student.name || '').toLowerCase();
      const email = (student.email || '').toLowerCase();
      const phone = (student.phone || '').toLowerCase();
      
      return name.includes(query) || 
             email.includes(query) || 
             phone.includes(query);
    });
  }
  
  return filtered;
});

// Debounce search query
let searchTimeout = null;
watch(searchQuery, (newValue) => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
  
  searchTimeout = setTimeout(() => {
    debouncedSearchQuery.value = newValue;
  }, 300); // 300ms debounce delay
});

// Lifecycle hooks
onMounted(async () => {
  if (!authStore.isAdmin && !authStore.isReception) {
    router.push('/login');
    return;
  }
  
  await fetchPlans();
  await Promise.all([
    fetchStudents(),
    fetchProfessors()
  ]);
});

// Methods
const fetchStudents = async () => {
  loading.value = true;
  error.value = '';

  try {
    if (plansList.value.length === 0) {
      await fetchPlans();
    }

    const students = await authStore.getUsersByCompany('student');
    const enrollments = await studentPlansStore.fetchActiveByCompany().catch(() => []);
    const enrollmentsByStudent = {};
    for (const enrollment of enrollments) {
      if (!enrollmentsByStudent[enrollment.studentId]) {
        enrollmentsByStudent[enrollment.studentId] = [];
      }
      enrollmentsByStudent[enrollment.studentId].push(enrollment);
    }

    const plansMap = plansByIdMap.value;
    studentsList.value = students.map((student) =>
      enrichStudentWithPlans(student, enrollmentsByStudent[student.id] || [], plansMap)
    );
  } catch (err) {
    error.value = 'Erro ao carregar alunos: ' + err.message;
    error.value = 'Erro ao carregar alunos. Tente novamente.';
  } finally {
    loading.value = false;
  }
};

const fetchPlans = async () => {
  try {
    const plans = await authStore.getPlans();
    plansList.value = [...plans].sort((a, b) =>
      String(a.title || '').localeCompare(String(b.title || ''), locale.value || 'pt', { sensitivity: 'base' })
    );

  } catch (err) {
    error.value = 'Erro ao carregar planos: ' + err.message;
    error.value = 'Erro ao carregar planos. Tente novamente.';
  }
};

const fetchProfessors = async () => {
  try {
    const professors = await authStore.getUsersByCompany('professor');
    professorsList.value = professors;
  } catch (err) {
    console.error('Error fetching professors:', err);
    error.value = 'Erro ao carregar professores. Tente novamente.';
  }
};

const openAddStudentModal = async () => {
  error.value = '';
  
  // Ensure professors and plans are loaded first
  if (professorsList.value.length === 0) {
    await fetchProfessors();
  }
  
  if (plansList.value.length === 0) {
    await fetchPlans();
  }
  
  // Check if there are professors available
  const hasProfessors = professorsList.value.length > 0;
  
  // Check if there are plans available
  const hasPlans = plansList.value.length > 0;
  
  // Show modal even if missing professors or plans - we'll show warnings inside the modal
  showAddStudentModal.value = true;
  
  // Reset validation messages
  missingProfessors.value = !hasProfessors;
  missingPlans.value = !hasPlans;
};

const closeAddStudentModal = () => {
  showAddStudentModal.value = false;
  
  // Reset form
  newStudent.name = '';
  newStudent.email = '';
  newStudent.phone = '';
  newStudent.password = '';
  newStudent.monthlyPlanId = '';
  newStudent.onDemandPlanIds = [];
  newStudent.professorId = '';
  confirmPassword.value = '';
  error.value = '';
};

const openEditStudentModal = async (student) => {
  // Ensure professors are loaded first
  if (professorsList.value.length === 0) {
    await fetchProfessors();
  }
  if (plansList.value.length === 0) {
    await fetchPlans();
  }

  const monthly = student.monthlyPlan || (!isOnDemandPlan(student.plan) ? student.plan : null);
  const onDemand = Array.isArray(student.onDemandPlans) && student.onDemandPlans.length
    ? student.onDemandPlans
    : (isOnDemandPlan(student.plan) ? [student.plan] : []);

  // Populate edit form with student data
  editingStudent.id = student.id;
  editingStudent.name = student.name;
  editingStudent.email = student.email;
  editingStudent.phone = student.phone || '';
  editingStudent.monthlyPlanId = monthly?.id || '';
  editingStudent.onDemandPlanIds = onDemand.map((p) => p.id).filter(Boolean);
  editingStudent.professorId = student.professorId || '';
  loginEmail.value = student.email || '';
  resetSent.value = false;
  
  // Show modal
  showEditStudentModal.value = true;
};

const closeEditStudentModal = () => {
  showEditStudentModal.value = false;
  
  // Reset form
  editingStudent.id = '';
  editingStudent.name = '';
  editingStudent.email = '';
  editingStudent.phone = '';
  editingStudent.monthlyPlanId = '';
  editingStudent.onDemandPlanIds = [];
  editingStudent.professorId = '';
  loginEmail.value = '';
  resetSent.value = false;
  error.value = '';
};

const sendStudentPasswordReset = async () => {
  if (!loginEmail.value) return;
  sendingReset.value = true;
  resetSent.value = false;
  error.value = '';
  try {
    await authStore.sendPasswordReset(loginEmail.value);
    resetSent.value = true;
  } catch (err) {
    error.value = err?.code === 'auth/user-not-found'
      ? t('admin.passwordResetUserNotFound')
      : (err?.message || t('admin.passwordResetFailed'));
  } finally {
    sendingReset.value = false;
  }
};

const updateStudent = async () => {
  error.value = '';

  const planIds = selectedPlanIds(editingStudent.monthlyPlanId, editingStudent.onDemandPlanIds);
  if (!planIds.length) {
    error.value = t('admin.selectAtLeastOnePlan');
    return;
  }

  const onlyOnDemand = !editingStudent.monthlyPlanId;
  if (onlyOnDemand) {
    editingStudent.professorId = ROTATION_VALUE;
  } else if (!editingStudent.professorId) {
    error.value = t('admin.selectProfessorOrRotationValidation');
    return;
  }

  const primaryPlanId = resolvePrimaryPlanId(planIds, plansByIdMap.value);
  isUpdating.value = true;

  try {
    await studentPlansStore.setStudentPlans(editingStudent.id, planIds, {
      plansById: plansByIdMap.value,
      primaryPlanId
    });

    await authStore.updateUser(editingStudent.id, {
      name: editingStudent.name,
      email: editingStudent.email,
      phone: editingStudent.phone,
      planId: primaryPlanId,
      professorId: editingStudent.professorId
    });

    await fetchStudents();
    closeEditStudentModal();
  } catch (err) {
    console.error('Error updating student:', err);
    error.value = 'Erro ao atualizar aluno: ' + err.message;
  } finally {
    isUpdating.value = false;
  }
};

const confirmDeleteStudent = (student) => {
  if (authStore.isReception) return;
  studentToDelete.value = student;
  showDeleteConfirmModal.value = true;
  error.value = '';
};

const cancelDelete = () => {
  showDeleteConfirmModal.value = false;
  studentToDelete.value = null;
  error.value = '';
};

const deleteStudent = async () => {
  if (authStore.isReception || !studentToDelete.value) return;
  
  isDeleting.value = true;
  error.value = '';
  
  try {
    await authStore.deleteUser(studentToDelete.value.id);
    
    const index = studentsList.value.findIndex(s => s.id === studentToDelete.value.id);
    if (index !== -1) {
      studentsList.value[index] = { ...studentsList.value[index], isActive: false };
    }
    
    cancelDelete();
  } catch (err) {
    console.error('Error deactivating student:', err);
    error.value = t('admin.errorDeactivating') + ': ' + err.message;
  } finally {
    isDeleting.value = false;
  }
};

const confirmReactivateStudent = (student) => {
  studentToDelete.value = student;
  reactivateStudent();
};

const reactivateStudent = async () => {
  if (!studentToDelete.value) return;
  
  isDeleting.value = true;
  error.value = '';
  
  try {
    await authStore.reactivateUser(studentToDelete.value.id);
    
    const index = studentsList.value.findIndex(s => s.id === studentToDelete.value.id);
    if (index !== -1) {
      studentsList.value[index] = { ...studentsList.value[index], isActive: true };
    }
    
    studentToDelete.value = null;
  } catch (err) {
    console.error('Error reactivating student:', err);
    error.value = t('admin.errorReactivating') + ': ' + err.message;
  } finally {
    isDeleting.value = false;
  }
};

const registerStudent = async () => {
  // Prevent multiple attempts
  if (isCreating.value) return;
  
  error.value = '';
  isCreating.value = true;

  const planIds = selectedPlanIds(newStudent.monthlyPlanId, newStudent.onDemandPlanIds);
  const onlyOnDemand = !newStudent.monthlyPlanId && planIds.length > 0;
  if (onlyOnDemand) {
    newStudent.professorId = ROTATION_VALUE;
  }
  
  // Check if we have plans and professors available (needed for non-rotation students; rotation is always an option)
  if (professorsList.value.length === 0 && newStudent.professorId !== ROTATION_VALUE) {
    error.value = 'Não é possível adicionar aluno: Nenhum professor cadastrado.';
    isCreating.value = false;
    missingProfessors.value = true;
    return;
  }
  
  if (plansList.value.length === 0) {
    error.value = 'Não é possível adicionar aluno: Nenhum plano cadastrado.';
    isCreating.value = false;
    missingPlans.value = true;
    return;
  }
  
  // Validate passwords match
  if (newStudent.password !== confirmPassword.value) {
    error.value = 'As senhas não coincidem';
    isCreating.value = false;
    return;
  }

  if (!planIds.length) {
    error.value = t('admin.selectAtLeastOnePlan');
    isCreating.value = false;
    return;
  }

  if (newStudent.monthlyPlanId && !newStudent.professorId) {
    error.value = t('admin.selectProfessorOrRotationValidation');
    isCreating.value = false;
    return;
  }

  const primaryPlanId = resolvePrimaryPlanId(planIds, plansByIdMap.value);
  
  try {
    const createdUser = await authStore.createUserForCompany(
      newStudent.email, 
      newStudent.password, 
      'student', 
      {
        name: newStudent.name,
        phone: newStudent.phone,
        planId: primaryPlanId,
        professorId: newStudent.professorId
      }
    );

    await studentPlansStore.setStudentPlans(createdUser.uid, planIds, {
      plansById: plansByIdMap.value,
      primaryPlanId
    });
    
    // Refresh students list
    await fetchStudents();
    
    // Close modal and reset form
    closeAddStudentModal();
  } catch (err) {
    // Set specific error messages based on Firebase error codes
    if (err.code === 'auth/email-already-in-use') {
      error.value = 'Este email já está em uso';
    } else if (err.code === 'auth/weak-password') {
      error.value = 'A senha é muito fraca. Use pelo menos 6 caracteres.';
    } else if (err.code === 'auth/invalid-email') {
      error.value = 'Email inválido. Verifique o formato.';
    } else if (err.code === 'auth/network-request-failed') {
      error.value = 'Falha na conexão. Verifique sua internet.';
    } else {
      error.value = 'Erro ao criar aluno: ' + (err.message || 'Tente novamente.');
    }
    console.error('Registration error:', err);
  } finally {
    isCreating.value = false;
  }
};

// Payment History
const showPaymentHistoryModal = ref(false);
const paymentHistoryStudent = ref(null);
const paymentHistoryList = ref([]);
const paymentHistoryOnDemand = ref(false);
const attendedClassCount = ref(0);
const loadingPayments = ref(false);
const paymentHistoryTotal = computed(() => paymentHistoryList.value.reduce((total, payment) => {
  return total + (parseFloat(payment.finalAmount || payment.amount || 0) || 0);
}, 0));
const deletingPaymentId = ref(null);

const openPaymentHistory = async (student) => {
  paymentHistoryStudent.value = student;
  showPaymentHistoryModal.value = true;
  loadingPayments.value = true;
  try {
    const authStore2 = useAuthStore();
    const paymentsQuery = query(
      collection(db, 'studentPayments'),
      where('companyId', '==', authStore2.companyId),
      where('studentId', '==', student.id)
    );
    const snapshot = await getDocs(paymentsQuery);
    const payments = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      paymentDate: doc.data().paymentDate?.toDate?.() ? doc.data().paymentDate.toDate().toISOString() : doc.data().paymentDate
    }));
    payments.sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));
    paymentHistoryList.value = payments;
    paymentHistoryOnDemand.value = isStudentOnDemand(student);
    attendedClassCount.value = 0;
    if (paymentHistoryOnDemand.value) {
      const classesSnapshot = await getDocs(query(
        collection(db, 'scheduledClasses'),
        where('studentId', '==', student.id)
      ));
      attendedClassCount.value = classesSnapshot.docs.filter(classDoc => classDoc.data().present === true).length;
    }
  } catch (err) {
    console.error('Error fetching payment history:', err);
    paymentHistoryList.value = [];
  } finally {
    loadingPayments.value = false;
  }
};

const closePaymentHistory = () => {
  showPaymentHistoryModal.value = false;
  paymentHistoryStudent.value = null;
  paymentHistoryList.value = [];
  paymentHistoryOnDemand.value = false;
  attendedClassCount.value = 0;
};

const showDeletePaymentConfirm = ref(false);
const paymentToDelete = ref(null);

const confirmDeletePayment = (payment) => {
  if (authStore.isReception) return;
  paymentToDelete.value = payment;
  showDeletePaymentConfirm.value = true;
};

const cancelDeletePayment = () => {
  showDeletePaymentConfirm.value = false;
  paymentToDelete.value = null;
};

const executeDeletePayment = async () => {
  if (!paymentToDelete.value) return;
  deletingPaymentId.value = paymentToDelete.value.id;
  try {
    await paymentsStore.deleteStudentPayment(paymentToDelete.value.id);
    paymentHistoryList.value = paymentHistoryList.value.filter(p => p.id !== paymentToDelete.value.id);
    showDeletePaymentConfirm.value = false;
    showSuccess(t('admin.paymentDeletedSuccess'));
    paymentToDelete.value = null;
  } catch (err) {
    console.error('Error deleting payment:', err);
  } finally {
    deletingPaymentId.value = null;
  }
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat(currencyLocale.value, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
};
</script>
