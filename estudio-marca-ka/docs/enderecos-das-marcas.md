# Um endereço por marca — o que você precisa fazer

**Para quê:** hoje o link do cliente é `estudiodemarca.kellyalbert.com.br/conecta`.
Quem apaga o `/conecta` cai no seu painel. Com o endereço próprio, o link vira
`conecta.kellyalbert.com.br` e **ali o seu painel não existe**: apagar o que vem
depois da barra devolve o estúdio da marca, não a sua gestão.

**O que já está pronto:** o app todo. Ele já reconhece o endereço e monta só o
estúdio daquela marca. Testado: em `conecta.kellyalbert.com.br`, os endereços
`/clientes`, `/cobrancas` e até `/forma` voltam para o estúdio do Conecta.

O que falta é **criar o endereço** — e isso é nas suas contas, em dois lugares.

---

## Os endereços

| Marca | Endereço |
| --- | --- |
| Conecta | `conecta.kellyalbert.com.br` |
| Forma | `forma.kellyalbert.com.br` |
| Lucas Martini | `martini.kellyalbert.com.br` |
| Shapes | `shapes.kellyalbert.com.br` |
| Grazi Martini | `grazi.kellyalbert.com.br` |
| KA (sua marca) | `ka.kellyalbert.com.br` |

**Comece pelo Conecta** — é o único cujos links já estão na mão de gente de fora.
Os outros podem vir depois, um de cada vez. Dá para parar na metade sem quebrar
nada: enquanto a marca não tem endereço próprio, o link antigo continua funcionando.

---

## Passo 1 · Netlify (2 minutos por marca)

1. Entre em **app.netlify.com** e abra o projeto **estudio-marca-ka**.
2. Menu da esquerda: **Domain management** (ou Domains).
3. Botão **Add a domain** → **Add domain alias**.
4. Escreva o endereço da marca, por exemplo `conecta.kellyalbert.com.br`, e confirme.
5. O Netlify vai mostrar um aviso de DNS e **o endereço para onde apontar**.
   Deve ser `estudio-marca-ka.netlify.app`. **Anote o que ele mostrar** — é esse
   valor que vai no passo 2, e não o que está escrito aqui, caso ele mostre outro.

Repita para cada marca que você quiser ligar.

---

## Passo 2 · Registro.br (2 minutos por marca)

1. Entre em **registro.br**, abra o domínio **kellyalbert.com.br**.
2. Vá em **Editar zona** (DNS).
3. Adicione **um registro novo**:

   - **Nome / Host:** `conecta`  ← só isso, sem o `.kellyalbert.com.br`
   - **Tipo:** `CNAME`
   - **Valor / Destino:** `estudio-marca-ka.netlify.app`  ← ou o que o Netlify mostrou

4. Salve.

⚠️ **Não mexa em mais nada na zona.** Os registros `mail` e `webmail` são o seu
e-mail — se saírem, o e-mail para de funcionar.

⚠️ **Não migre o DNS do domínio para o Netlify**, mesmo se ele sugerir. Pelo
mesmo motivo. Só o registro novo, acima.

---

## Passo 3 · Esperar e conferir

O endereço novo leva de alguns minutos a algumas horas para funcionar (o certificado
de segurança sai sozinho depois disso). Para conferir, abra no celular:

- `conecta.kellyalbert.com.br` → tem que abrir o estúdio do Conecta, sem login.
- `conecta.kellyalbert.com.br/clientes` → tem que voltar para o estúdio do Conecta.

Se o segundo abrir o seu painel, me avise — é sinal de que algo não pegou.

---

## Passo 4 · Me avise (eu fecho a porta do link antigo)

Quando os endereços estiverem no ar, me diga quais ficaram prontos. Eu faço
`estudiodemarca.kellyalbert.com.br/conecta` **redirecionar** para
`conecta.kellyalbert.com.br`.

A partir daí o link antigo deixa de ser uma porta: quem tem o link vai parar no
endereço da marca, e o endereço do seu sistema nunca aparece na barra dele.

---

## Enquanto isso

Seu painel está **sem login** de novo, como você pediu. Então, até o passo 4
estar feito, quem tem o link antigo (`estudiodemarca.kellyalbert.com.br/conecta`)
ainda consegue chegar na sua gestão apagando o final do endereço.

Se quiser, dá para trancar de novo a qualquer momento — é uma linha de código e
uns dois minutos. É só pedir.

## Depois: mandar o link novo

Com o endereço no ar, reenvie para o cliente o link da marca dele e peça para
apagar o atalho antigo e salvar de novo. O atalho velho continua apontando para
o endereço antigo — o aparelho guarda o endereço de quando foi salvo.
