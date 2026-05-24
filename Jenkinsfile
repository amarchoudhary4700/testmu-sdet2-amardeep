pipeline {
  agent { label 'qa-runner' }

  parameters {
    choice(name: 'RUN_TYPE', choices: ['pr', 'nightly', 'smoke-only'], description: 'Which suite to run')
    string(name: 'BRANCH', defaultValue: 'main', description: 'Branch to test')
  }

  environment {
    BASE_URL     = credentials('STAGING_BASE_URL')
    API_BASE_URL = credentials('STAGING_API_BASE_URL')
    ADMIN_EMAIL  = credentials('STAGING_ADMIN_EMAIL')
    ADMIN_PASSWORD = credentials('STAGING_ADMIN_PASSWORD')
    API_KEY      = credentials('STAGING_API_KEY')
    NODE_VERSION = '24'
  }

  options {
    timeout(time: 30, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '30'))
    timestamps()
  }

  stages {

    stage('Setup') {
      steps {
        sh '''
          node --version
          npm ci
          npx playwright install --with-deps chromium firefox
        '''
      }
    }

    // ── PR: smoke + API ───────────────────────────────────────────────────
    stage('PR — API Tests') {
      when { expression { params.RUN_TYPE == 'pr' } }
      steps {
        sh 'npx playwright test --project=api --reporter=junit,line'
      }
      post {
        always {
          junit 'reports/junit.xml'
        }
      }
    }

    stage('PR — Smoke Suite') {
      when { expression { params.RUN_TYPE == 'pr' } }
      steps {
        sh 'npx playwright test --grep @smoke'
      }
      post {
        always {
          junit 'reports/junit.xml'
          publishHTML([
            allowMissing: false,
            alwaysLinkToLastBuild: true,
            keepAll: true,
            reportDir: 'reports/html',
            reportFiles: 'index.html',
            reportName: 'Playwright Report'
          ])
        }
      }
    }

    // ── Nightly: full regression, matrix projects ─────────────────────────
    stage('Nightly — Full Regression') {
      when { expression { params.RUN_TYPE == 'nightly' } }
      parallel {
        stage('api') {
          steps { sh 'npx playwright test --project=api' }
        }
        stage('ui') {
          steps { sh 'npx playwright test --project=ui' }
        }
        stage('e2e') {
          steps { sh 'npx playwright test --project=e2e' }
        }
        stage('cross-browser') {
          steps { sh 'npx playwright test --project=chromium-smoke --project=firefox-smoke' }
        }
      }
      post {
        always {
          publishHTML([
            allowMissing: false,
            alwaysLinkToLastBuild: true,
            keepAll: true,
            reportDir: 'reports/html',
            reportFiles: 'index.html',
            reportName: 'Playwright Report'
          ])
          // Archive trace zips for failed tests
          archiveArtifacts artifacts: 'reports/test-results/**/*.zip', allowEmptyArchive: true
        }
        failure {
          emailext(
            subject: "❌ Nightly Regression Failed — ${env.JOB_NAME} #${env.BUILD_NUMBER}",
            body: """
              <p>Nightly regression run failed.</p>
              <p><b>Branch:</b> ${params.BRANCH}</p>
              <p><b>Build:</b> <a href="${env.BUILD_URL}">${env.BUILD_URL}</a></p>
              <p>Check the Playwright report and attached traces for details.</p>
            """,
            mimeType: 'text/html',
            to: '${DEFAULT_RECIPIENTS}'
          )
        }
      }
    }

  }

  post {
    always {
      cleanWs()
    }
  }
}
