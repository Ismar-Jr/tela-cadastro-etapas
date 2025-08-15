/**
 * Avança para o próximo step do formulário.
 * @param {number} step - Número do step para ativar.
 */
function nextStep(step) {
    // Remove a classe 'active' do step atualmente ativo
    document.querySelector(`.step.active`).classList.remove('active');

    // Adiciona a classe 'active' ao step alvo
    document.querySelector(`.step[data-step="${step}"]`).classList.add('active');
}

/**
 * Volta para o step anterior do formulário.
 * @param {number} step - Número do step para ativar.
 */
function prevStep(step) {
    // Mesma lógica de nextStep, mas usada para retroceder
    document.querySelector(`.step.active`).classList.remove('active');
    document.querySelector(`.step[data-step="${step}"]`).classList.add('active');
}

/**
 * Verifica a validade do input antes de avançar para o próximo step.
 * @param {number} currentStep - Step atual.
 * @param {number} next - Step que será ativado se válido.
 * @param {string} inputId - ID do input ou name do grupo de rádio a validar.
 */
function checkValidityAndNext(currentStep, next, inputId) {
    // Seleciona inputs do tipo rádio pelo atributo 'name'
    const radioGroup = document.querySelectorAll(`input[name="${inputId}"]`);
    let isValid = false;

    // Validação para grupo de rádio
    if (radioGroup.length > 0 && radioGroup[0].type === 'radio') {
        // Checa se algum rádio está selecionado
        isValid = Array.from(radioGroup).some(radio => radio.checked);

        if (!isValid) {
            // Mostra mensagem de erro do navegador
            radioGroup[0].reportValidity();
            console.log(`Validação falhou no Step ${currentStep}, grupo de rádio: ${inputId}`);

            // Limpa a mensagem após 3 segundos
            setTimeout(() => radioGroup[0].setCustomValidity(''), 3000);
        }

    } else {
        // Validação para inputs normais (texto, email, password, etc.)
        const input = document.getElementById(inputId);
        isValid = input.checkValidity();

        // Validação específica para senha
        if (input.type === "password") {
            const senha = input.value;
            // Regex para senha forte: ≥6 chars, 1 maiúscula, 1 número, 1 especial
            const senhaForte = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{6,}$/;

            if (!senhaForte.test(senha)) {
                isValid = false;
                input.setCustomValidity("A senha deve ter pelo menos 6 caracteres, 1 letra maiúscula, 1 número e 1 caractere especial.");
                input.reportValidity();
                console.log(`Validação de senha falhou no Step ${currentStep}`);

                // Limpa mensagem após 3 segundos
                setTimeout(() => input.setCustomValidity(''), 3000);
            } else {
                input.setCustomValidity("");
            }
        }

        // Se input inválido, mostra mensagem de erro
        if (!isValid) {
            input.reportValidity();
            console.log(`Validação falhou no Step ${currentStep}, campo: ${inputId}`);
            setTimeout(() => input.setCustomValidity(''), 3000);
        }
    }

    // Se válido, avança para o próximo step
    if (isValid) {
        nextStep(next);
    }
}


/**
 * Verifica se a senha e a confirmação coincidem.
 * Se coincidir, avança para o Step 6.
 * Caso contrário, mostra mensagem de erro temporária.
 */
function checkPasswordConfirmation() {
    const senhaOriginal = document.getElementById("user_password").value;
    const senhaConfirm = document.getElementById("user_password_confirm").value;
    const inputConfirm = document.getElementById("user_password_confirm");

    if (senhaOriginal !== senhaConfirm) {
        inputConfirm.setCustomValidity("As senhas não coincidem.");
        inputConfirm.reportValidity();
        console.log("Confirmação de senha falhou no Step 5");

        // Limpa a mensagem de erro após 3 segundos
        setTimeout(() => inputConfirm.setCustomValidity(''), 3000);
    } else {
        inputConfirm.setCustomValidity(""); // limpa mensagem de erro
        nextStep(6); // avança para o Step 6
    }
}

/**
 * Preenche o Step de revisão (Step 7) com os valores informados pelo usuário.
 */
function populateReviewStep() {
    const name = document.getElementById("user_name").value;
    const email = document.getElementById("user_email").value;
    const planRadio = document.querySelector('input[name="user_plan"]:checked');
    const plan = planRadio ? planRadio.value : "Não selecionado";

    // Atualiza o conteúdo do Step de revisão
    document.getElementById("review_name").textContent = name || "Não informado";
    document.getElementById("review_email").textContent = email || "Não informado";
    document.getElementById("review_plan").textContent = plan;
}

/**
 * Função auxiliar para abrir o Step de revisão (Step 7).
 * Deve ser chamada antes de mostrar o Step 7.
 */
function goToReviewStep() {
    populateReviewStep(); // Preenche os campos do review
    nextStep(7);          // Mostra o Step 7
}

/**
 * Evento de submit do formulário multi-step.
 * Faz validação final, integra com reCAPTCHA e envia via fetch.
 */
document.getElementById('multi-step-form').addEventListener('submit', async function (e) {
    e.preventDefault(); // Evita envio padrão do formulário

    const mensagem = document.getElementById('final-field');
    if (!mensagem.checkValidity()) {
        // Mostra mensagem de erro do navegador se campo inválido
        mensagem.reportValidity();
        return;
    }

    // Coleta dados do formulário usando FormData
    const form = document.getElementById('multi-step-form');
    const formData = new FormData(form);

    try {
        // Integração com Google reCAPTCHA v3
        const token = await new Promise((resolve, reject) => {
            grecaptcha.ready(() => {
                grecaptcha
                    .execute('6LemsBgrAAAAADmOnOEDkpDGRbUMN7DrfgprfIKc', { action: 'submit' })
                    .then(resolve)
                    .catch(reject);
            });
        });

        // Define o token nos campos com class 'token'
        const tokens = document.getElementsByClassName('token');
        for (const tokenField of tokens) {
            tokenField.value = token;
        }

        // Adiciona o token ao FormData para envio
        formData.append('g-recaptcha-response', token);

        // Depuração: exibe os dados do FormData no console
        console.log('Dados do formulário a serem enviados:');
        for (const [key, value] of formData.entries()) {
            console.log(`${key}: ${value}`);
        }

        // Envio dos dados via fetch para a API
        const response = await fetch(`${window.location.origin}/api-foms-site/api.php`, {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            console.log('Formulário enviado com sucesso!');
            // Redireciona para página de agradecimento
            window.location.href = `${window.location.origin}/agradecimento/`;
        } else {
            const errorText = await response.text();
            console.error('Erro ao enviar o formulário:', response.status, errorText);
            alert('Erro ao enviar o formulário. Tente novamente.');
        }

    } catch (error) {
        console.error('Erro na requisição ou reCAPTCHA:', error);
        alert('Ocorreu um erro. Verifique sua conexão e tente novamente.');
    }
});



// SVG olho aberto
const eyeOpenSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor">
  <circle cx="32" cy="32" r="10"/>
  <path d="M2,32 C12,12 52,12 62,32 C52,52 12,52 2,32 Z" fill="none" stroke="currentColor" stroke-width="4"/>
</svg>`;

// SVG olho fechado (mesmo olho, com barra diagonal)
const eyeClosedSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor">
  <circle cx="32" cy="32" r="10"/>
  <path d="M2,32 C12,12 52,12 62,32 C52,52 12,52 2,32 Z" fill="none" stroke="currentColor" stroke-width="4"/>
  <line x1="10" y1="10" x2="54" y2="54" stroke="currentColor" stroke-width="4" />
</svg>`;

// Adiciona evento de alternância nos botões
document.querySelectorAll('.toggle-password').forEach(function(el) {
  el.addEventListener('click', function() {
    const input = el.previousElementSibling;
    if (input.type === 'password') {
      input.type = 'text';
      el.innerHTML = eyeClosedSVG; // olho com barra
    } else {
      input.type = 'password';
      el.innerHTML = eyeOpenSVG; // olho aberto
    }
  });
});


