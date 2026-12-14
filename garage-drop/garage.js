const kits = [...document.querySelectorAll('.kit')];
const tabs = document.querySelector('.tabs');
function show(index) {
  kits.forEach((kit,i) => {
    kit.hidden = i !== index;
    tabs.children[i].setAttribute('aria-pressed',String(i===index));
  });
}
kits.forEach((kit,i) => {
  const button = document.createElement('button');
  button.textContent = kit.dataset.bike;
  button.onclick = () => show(i);
  tabs.append(button);
});
show(0);
tabs.hidden = false;
