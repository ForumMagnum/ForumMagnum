import React, { useState, useEffect } from "react";
// import { loadStripe } from "@stripe/stripe-js";
// import { DatabasePublicSetting } from "../../lib/publicSettings";
import { useTracking } from "../../lib/analyticsEvents";

// const stripePublicKeySetting = new DatabasePublicSetting<null|string>('stripe.publicKey', null)

// deprecated
// 
// Make sure to call `loadStripe` outside of a component’s render to avoid
// recreating the `Stripe` object on every render.
// const stripePublicKey = stripePublicKeySetting.get()
// const stripePromise = stripePublicKey && loadStripe(stripePublicKey);

const ProductDisplay = ({handleClickAmazon, text="Amazon"}: {
  handleClickAmazon: (event: any) => void,
  // handleClickStripe: (event: any)=>void,
  text?: string,
}) => {
  return <>
    <button className="mb-2 h-9 min-w-[140px] cursor-pointer rounded-[6px] border-none bg-book-checkout-button px-4 type-comment text-[14px] font-medium text-always-white shadow-[0_4px_5.5px_0_--alpha(var(--lw-color-grey-alpha)/7%)] transition-all duration-200 hover:opacity-80 max-sm:w-[175px]" id="checkout-button-amazon-us" role="link" onClick={handleClickAmazon}>
      {`${text} (US) - $30`}
    </button>
    {/* <button className={classNames(classes.checkoutButton, classes.intlButton)} id="checkout-button" role="link" onClick={handleClickStripe}>
      {`${text} (international) - $29`}
    </button> */}
  </>
};
const Message = ({ message }: {message: string}) => {
  return (
    <section>
      <p>{message}</p>
    </section>
  );
};
function BookCheckout({ignoreMessages = false, text, link}: {ignoreMessages?: boolean, text?: string, link: string}) {
  const [message, setMessage] = useState("");
  const { captureEvent } = useTracking()
  
  useEffect(() => {
    // Check to see if this is a redirect back from Checkout
    const query = new URLSearchParams(window.location.search);
    if (query.get("success")) {
      setMessage("Order placed! You will receive an email confirmation.");
    }
  }, []);
  const handleClickAmazon = async (event: Event) => {
    captureEvent("preOrderButtonClicked")
    window.open(link, '_blank');
  }

  return <div className="type-comment max-sm:max-w-[200px]">
    { (message && !ignoreMessages) ? (
      <Message message={message} />
    ) : (
      <ProductDisplay handleClickAmazon={handleClickAmazon} text={text}/>
    ) }
  </div>
}

export default BookCheckout;


