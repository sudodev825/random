const left = document.getElementById("left-side");
let widthPercentage = 50;
let direction = 1; // 1 for increasing width, -1 for decreasing width

const moveLeftSide = () => {
    widthPercentage += direction * 0.15;

    if (widthPercentage >= 100) {
        direction = -1;
    } else if (widthPercentage <= 0) {
        direction = 1;
    }

    left.style.width = `${widthPercentage}%`;
};

setInterval(moveLeftSide, 5);