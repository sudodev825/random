const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const specialCharacters = "@_#%$&+-*/?!.,;:{}[]()=<>'\"";

let interval;

document.querySelector("h1").onmouseover = (event) => {
    let iteration = 0;

    clearInterval(interval);

    interval = setInterval(() => {
        event.target.innerText = event.target.dataset.value
            .split("")
            .map((letter, index) => {
                if (index < iteration) {
                    return event.target.dataset.value[index];
                }
                if (specialCharacters.includes(letter)) {
                    return specialCharacters[
                        Math.floor(Math.random() * specialCharacters.length)
                    ];
                }

                return letters[Math.floor(Math.random() * letters.length)];
            })
            .join("");

        if (iteration >= event.target.dataset.value.length) {
            clearInterval(interval);
        }

        iteration += 1/3;
    }, 30);
};